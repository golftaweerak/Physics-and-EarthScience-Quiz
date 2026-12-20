import { authManager } from './auth-manager.js';
import { db } from './firebase-config.js';
import { collection, query, orderBy, limit, getDocs, where, getCountFromServer } from "firebase/firestore";
import { XP_THRESHOLDS, TRACK_TITLES, PROFICIENCY_GROUPS, getLevelBorderClass, getAvatarFrameClass } from './gamification.js';
import { openProfileModal } from './profile-modal.js';
import { escapeHtml, isSafeAvatarUrl, toSafeInt, formatLeaderboardDisplayName } from './utils.js';

function getLevelInfoForLeaderboard(xp, type) {
    let track = 'overall';
    if (type === 'physicsTrackXP') track = 'physics';
    else if (type === 'earthTrackXP') track = 'earth';
    else if (type === 'posnEarthTrackXP') track = 'posn_earth';
    else if (type === 'posnAstroTrackXP') track = 'posn_astro';

    // Map specific proficiency fields to their main tracks
    for (const group of Object.values(PROFICIENCY_GROUPS)) {
        if (group.field === type) {
            track = group.track;
            break;
        }
    }

    const safeXp = toSafeInt(xp, 0);
    let level = 1;
    for (const threshold of XP_THRESHOLDS) {
        if (safeXp >= threshold.xp) {
            level = threshold.level;
        } else {
            break;
        }
    }

    const titles = TRACK_TITLES[track] || TRACK_TITLES.overall;
    const titleIndex = Math.min(Math.max(0, level - 1), titles.length - 1);
    const title = titles[titleIndex];
    return { level, title };
}

function computeUserScore(user, type) {
    let score = toSafeInt(user[type], 0);
    const trackMap = {
        physicsTrackXP: 'physics',
        earthTrackXP: 'earth',
        posnEarthTrackXP: 'posn_earth',
        posnAstroTrackXP: 'posn_astro',
    };
    const track = trackMap[type];
    if (track) {
        let calculatedTrackXP = 0;
        for (const group of Object.values(PROFICIENCY_GROUPS)) {
            if (group.track === track) {
                calculatedTrackXP += toSafeInt(user[group.field], 0);
            }
        }
        score = Math.max(score, calculatedTrackXP);
    }
    return score;
}

export async function initializeLeaderboard() {
    const listContainer = document.getElementById('leaderboard-list-full');
    const tabs = document.querySelectorAll('.leaderboard-tab');

    if (!listContainer || tabs.length === 0) return;

    let activeType = 'xp';
    let activeRequestId = 0;
    const userLookup = new Map();

    // Single delegated click/keyboard handler using in-memory Map lookup
    if (!listContainer.dataset.lbDelegated) {
        listContainer.dataset.lbDelegated = 'true';
        const openRow = (row) => {
            const userData = userLookup.get(row.dataset.userKey);
            if (userData) openProfileModal(userData, row);
        };
        listContainer.addEventListener('click', (e) => {
            const row = e.target.closest('.leaderboard-row-item');
            if (row) openRow(row);
        });
        listContainer.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                const row = e.target.closest('.leaderboard-row-item');
                if (!row) return;
                e.preventDefault();
                openRow(row);
            }
        });
    }

    const renderList = async (type) => {
        activeType = type;
        const requestId = ++activeRequestId;

        listContainer.innerHTML = `
            <div class="flex flex-col items-center justify-center h-64 text-gray-500">
                <svg class="animate-spin h-8 w-8 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                <span>กำลังโหลดอันดับ...</span>
            </div>
        `;

        try {
            const usersRef = collection(db, 'users');
            const q = query(usersRef, orderBy(type, 'desc'), limit(50)); // Fetch top 50
            const querySnapshot = await authManager.retryOperation(() => getDocs(q));
            if (requestId !== activeRequestId) return;

            const leaderboard = [];
            querySnapshot.forEach((doc) => {
                const raw = doc.data() || {};
                leaderboard.push({
                    id: doc.id,
                    ...raw,
                    _computedScore: computeUserScore(raw, type),
                    _safeLevel: Math.max(1, toSafeInt(raw.level, 1)),
                });
            });

            // Re-sort deterministically using sanitized numeric scores
            leaderboard.sort((a, b) => {
                if (b._computedScore !== a._computedScore) return b._computedScore - a._computedScore;
                if (b._safeLevel !== a._safeLevel) return b._safeLevel - a._safeLevel;
                return String(a.displayName || '').localeCompare(String(b.displayName || ''), 'th');
            });

            if (leaderboard.length === 0) {
                listContainer.innerHTML = `<div class="text-center py-16 text-gray-500">ยังไม่มีข้อมูลการจัดอันดับ</div>`;
                return;
            }

            const currentUser = authManager?.currentUser;
            const currentUserId = currentUser ? currentUser.uid : null;
            const localState = (await authManager.loadUserData()) || {};
            if (requestId !== activeRequestId) return;

            const userInTop50 = leaderboard.some(u => u.id === currentUserId);
            let userRankData = null;

            if (!userInTop50 && currentUserId) {
                try {
                    const userScore = computeUserScore(localState, type);
                    const rankQuery = query(usersRef, where(type, '>', userScore));
                    const snapshot = await authManager.retryOperation(() => getCountFromServer(rankQuery));
                    if (requestId !== activeRequestId) return;
                    const rank = toSafeInt(snapshot.data().count, 0) + 1;

                    userRankData = {
                        rank,
                        id: currentUserId,
                        displayName: localState.displayName,
                        avatar: localState.avatar,
                        selectedTitle: localState.selectedTitle,
                        level: Math.max(1, toSafeInt(localState.level, 1)),
                        xp: toSafeInt(localState.xp, 0),
                        quizzesCompleted: toSafeInt(localState.quizzesCompleted, 0),
                        totalQuestionsAnswered: toSafeInt(localState.totalQuestionsAnswered, 0),
                        totalCorrectAnswers: toSafeInt(localState.totalCorrectAnswers, 0),
                        badges: Array.isArray(localState.badges) ? localState.badges : [],
                        unlockedAchievements: Array.isArray(localState.unlockedAchievements) ? localState.unlockedAchievements : [],
                        score: userScore,
                        _computedScore: userScore,
                        _safeLevel: Math.max(1, toSafeInt(localState.level, 1)),
                        isMe: true
                    };
                } catch (err) {
                    console.warn("Failed to fetch user rank:", err);
                }
            }

            // Standard competition ranks (ties share the same rank)
            let prevScore = null;
            let prevRank = 0;
            const rankedLeaderboard = leaderboard.map((user, index) => {
                const rank = user._computedScore === prevScore ? prevRank : index + 1;
                prevScore = user._computedScore;
                prevRank = rank;
                return { user, rank };
            });

            // --- Rank Change Logic (Local Tracking) ---
            let myRankChange = null;
            if (currentUserId) {
                let currentRank = null;
                if (userInTop50) {
                    const found = rankedLeaderboard.find(entry => entry.user.id === currentUserId);
                    currentRank = found ? found.rank : null;
                } else if (userRankData) {
                    currentRank = userRankData.rank;
                }

                if (typeof currentRank === 'number') {
                    const storageKey = `lb_last_rank_${type}_${currentUserId}`;
                    let lastData = null;
                    try {
                        lastData = JSON.parse(localStorage.getItem(storageKey));
                    } catch {
                        lastData = null;
                    }

                    if (lastData && typeof lastData.rank === 'number') {
                        myRankChange = lastData.rank - currentRank;
                    }

                    try {
                        localStorage.setItem(storageKey, JSON.stringify({ rank: currentRank, timestamp: Date.now() }));
                    } catch {
                        // Ignore storage quota / private-mode errors
                    }
                }
            }

            userLookup.clear();

            const renderRow = (user, rank, isMe) => {
                const score = isMe && user.score !== undefined ? toSafeInt(user.score, 0) : toSafeInt(user._computedScore, 0);

                // Rank Change UI (higher contrast for WCAG AA)
                let changeHtml = '';
                const change = isMe ? myRankChange : (typeof user.rankChange === 'number' ? user.rankChange : null);

                if (change !== null && change !== 0) {
                    const isUp = change > 0;
                    const colorClass = isUp ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400';
                    const icon = isUp ? '▲' : '▼';
                    changeHtml = `<div class="text-[10px] font-bold ${colorClass} flex items-center justify-center -mt-1">${icon} ${Math.abs(change)}</div>`;
                } else if (change === 0) {
                    changeHtml = `<div class="text-[10px] font-bold text-gray-400 flex items-center justify-center -mt-1">-</div>`;
                }

                let rankIcon = rank;
                let rankClass = "text-gray-500 text-lg";

                // Only award podium medals when score > 0
                if (score > 0) {
                    if (rank === 1) { rankIcon = '🥇'; rankClass = "text-3xl"; }
                    else if (rank === 2) { rankIcon = '🥈'; rankClass = "text-3xl"; }
                    else if (rank === 3) { rankIcon = '🥉'; rankClass = "text-3xl"; }
                }

                const rankDisplay = `
                    <div class="flex flex-col items-center justify-center w-8">
                        <span class="font-bold ${rankClass}">${rankIcon}</span>
                        ${changeHtml}
                    </div>
                `;

                const scoreFormatted = score.toLocaleString();
                let level, rankTitle;

                if (type === 'xp') {
                    level = Math.max(1, toSafeInt(user.level, 1));
                    const titles = TRACK_TITLES.overall;
                    const titleIndex = Math.min(Math.max(0, level - 1), titles.length - 1);
                    rankTitle = titles[titleIndex];
                } else {
                    const levelInfo = getLevelInfoForLeaderboard(score, type);
                    level = levelInfo.level;
                    rankTitle = levelInfo.title;
                }

                const avatar = String(user.avatar || '🧑‍🎓');
                const isImage = avatar.includes('/') || avatar.includes('.');
                const avatarContent = isImage
                    ? (isSafeAvatarUrl(avatar)
                        ? `<img src="${escapeHtml(avatar)}" alt="Avatar" class="w-full h-full rounded-full object-cover">`
                        : `<span class="text-2xl sm:text-3xl">🧑‍🎓</span>`)
                    : `<span class="text-2xl sm:text-3xl">${escapeHtml(avatar)}</span>`;

                const levelBorderClass = getLevelBorderClass(level);
                const avatarFrameClass = getAvatarFrameClass(avatar, 'small');
                const safeDisplayName = escapeHtml(formatLeaderboardDisplayName(user.displayName));
                const safeRankTitle = escapeHtml(rankTitle);
                const safeSelectedTitle = user.selectedTitle ? escapeHtml(user.selectedTitle) : '';
                const userKey = `${user.id || 'row'}_${rank}_${isMe ? 'me' : 'u'}`;
                userLookup.set(userKey, {
                    id: user.id,
                    displayName: user.displayName,
                    avatar: user.avatar,
                    selectedTitle: user.selectedTitle,
                    level: Math.max(1, toSafeInt(user.level, 1)),
                    xp: toSafeInt(user.xp, 0),
                    quizzesCompleted: toSafeInt(user.quizzesCompleted, 0),
                    totalQuestionsAnswered: toSafeInt(user.totalQuestionsAnswered, 0),
                    totalCorrectAnswers: toSafeInt(user.totalCorrectAnswers, 0),
                    badges: Array.isArray(user.badges) ? user.badges : [],
                    unlockedAchievements: Array.isArray(user.unlockedAchievements) ? user.unlockedAchievements : [],
                });

                const avatarHtml = `
                    <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-full p-0.5 shadow-md ${levelBorderClass}">
                        <div class="w-full h-full rounded-full bg-white dark:bg-gray-800 flex items-center justify-center overflow-hidden ${avatarFrameClass}">
                            ${avatarContent}
                        </div>
                    </div>
                `;

                return `
                    <div role="button" tabindex="0" data-user-key="${escapeHtml(userKey)}" class="leaderboard-row-item cursor-pointer flex items-center gap-2.5 sm:gap-4 p-2.5 sm:p-3 rounded-xl ${isMe ? 'bg-blue-50 border-2 border-blue-200 dark:bg-blue-900/50 dark:border-blue-700 shadow-lg scale-[1.01] z-10 relative' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'} transition-all duration-200">
                        <div class="flex-shrink-0">${rankDisplay}</div>
                        <div class="flex-shrink-0">${avatarHtml}</div>
                        <div class="flex-grow min-w-0 flex flex-col justify-center">
                            <div class="font-bold text-sm sm:text-lg leading-snug text-gray-800 dark:text-gray-200 line-clamp-2 sm:truncate">
                                ${safeDisplayName} ${isMe ? '<span class="text-xs sm:text-sm text-blue-600 dark:text-blue-400 ml-1">(คุณ)</span>' : ''}
                            </div>
                            <div class="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-x-2">
                                <span class="font-bold text-gray-600 dark:text-gray-300">(Lv.${level})</span>
                                <span class="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">${safeRankTitle}</span>
                                ${safeSelectedTitle ? `<span class="hidden sm:inline text-gray-400 dark:text-gray-600">•</span> <span class="truncate max-w-[150px] sm:max-w-none">《 ${safeSelectedTitle} 》</span>` : ''}
                            </div>
                        </div>
                        <div class="flex-shrink-0 text-right">
                            <div class="font-mono font-bold text-blue-600 dark:text-blue-400 text-base sm:text-lg">
                                ${scoreFormatted}
                            </div>
                            <div class="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 font-medium uppercase">XP</div>
                        </div>
                    </div>
                `;
            };

            let listHtml = rankedLeaderboard.map(({ user, rank }) => renderRow(user, rank, user.id === currentUserId)).join('');

            if (userRankData) {
                listHtml += `
                    <div class="flex items-center justify-center py-2 opacity-60">
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                        <div class="h-1.5 w-1.5 bg-gray-400 rounded-full mx-1"></div>
                    </div>
                    ${renderRow(userRankData, userRankData.rank, true)}
                `;
            }

            listContainer.innerHTML = listHtml;

        } catch (error) {
            if (requestId !== activeRequestId) return;
            console.error("Leaderboard error:", error);
            listContainer.innerHTML = `<div class="text-center py-16 text-red-500">ไม่สามารถโหลดข้อมูลได้<br>กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต</div>`;
        }
    };

    const groupButtons = document.querySelectorAll('.leaderboard-group-btn');
    const activateTab = (tab) => {
        if (!tab) return;
        tabs.forEach(t => {
            t.classList.remove('bg-blue-600', 'text-white', 'shadow-md');
            t.classList.add('bg-gray-100', 'dark:bg-gray-700', 'text-gray-600', 'dark:text-gray-300', 'hover:bg-gray-200', 'dark:hover:bg-gray-600');
            t.setAttribute('aria-selected', 'false');
        });
        tab.classList.remove('bg-gray-100', 'dark:bg-gray-700', 'text-gray-600', 'dark:text-gray-300', 'hover:bg-gray-200', 'dark:hover:bg-gray-600');
        tab.classList.add('bg-blue-600', 'text-white', 'shadow-md');
        tab.setAttribute('aria-selected', 'true');
        renderList(tab.dataset.type);
    };

    tabs.forEach(tab => {
        tab.addEventListener('click', () => activateTab(tab));
    });

    if (groupButtons.length > 0) {
        const setActiveGroup = (groupName, shouldLoadFirst = true) => {
            groupButtons.forEach(btn => {
                const isActive = btn.dataset.group === groupName;
                btn.setAttribute('aria-pressed', String(isActive));
                btn.className = isActive
                    ? 'leaderboard-group-btn whitespace-nowrap py-1.5 px-3.5 rounded-lg text-xs sm:text-sm font-bold font-kanit transition-all bg-slate-800 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm'
                    : 'leaderboard-group-btn whitespace-nowrap py-1.5 px-3.5 rounded-lg text-xs sm:text-sm font-semibold font-kanit transition-all bg-gray-100 dark:bg-gray-700/70 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600';
            });

            let firstTab = null;
            tabs.forEach(tab => {
                const matches = tab.dataset.group === groupName;
                tab.classList.toggle('hidden', !matches);
                if (matches && !firstTab) firstTab = tab;
            });
            if (shouldLoadFirst && firstTab) {
                activateTab(firstTab);
            }
        };

        groupButtons.forEach(btn => {
            btn.addEventListener('click', () => setActiveGroup(btn.dataset.group, true));
        });
        setActiveGroup('overview', false);
    }

    if (typeof authManager.waitForAuthReady === 'function') {
        await authManager.waitForAuthReady();
    }
    if (typeof authManager.onUserChange === 'function') {
        authManager.onUserChange(() => renderList(activeType));
    }

    renderList('xp');
}