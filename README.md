# Physics & Earth Science Quiz Platform

<div align="center">
  <img src="https://img.shields.io/github/license/golftaweerak/Physics-and-EarthScience-Quiz" alt="License">
  <img src="https://img.shields.io/github/deployments/golftaweerak/Physics-and-EarthScience-Quiz/github-pages?label=GitHub%20Pages" alt="GitHub Pages">
  <img src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white" alt="Vite 7">
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4">
  <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase&logoColor=black" alt="Firebase">
  <img src="https://img.shields.io/badge/Vitest-187%20Tests-6E9F18?logo=vitest&logoColor=white" alt="Vitest">
</div>

<br>

<div align="center">
  <img src="docs/screenshots/home-desktop.png" alt="หน้าแรกแพลตฟอร์มแบบฝึกหัดฟิสิกส์ ดาราศาสตร์ และวิทยาศาสตร์โลก" width="90%">
  <p><i>หน้าแรก: สลับสายการเรียน การ์ดทำต่อจากเดิม ค้นหาด่วน ตัวกรองสถานะ และปุ่มลัดสุ่ม/เล่นกับเพื่อน/สร้างชุดเอง</i></p>
</div>

เว็บแอปพลิเคชันแบบฝึกหัดออนไลน์สำหรับนักเรียนระดับ **มัธยมศึกษาตอนปลาย** และผู้เตรียมสอบ **สอวน. (POSN)** ในสาขาวิชา **ฟิสิกส์**, **ดาราศาสตร์** และ **วิทยาศาสตร์โลกและอวกาศ** รองรับระบบ Gamification แบบ RPG, การแข่งขันแบบเรียลไทม์, เครื่องคิดเลขวิทยาศาสตร์และแคลคูลัสในตัว รวมถึงระบบตรวจสอบคะแนนและเครื่องมือผู้สอน

<div align="center">

**[🚀 เข้าสู่เว็บไซต์ (Live Demo)](https://golftaweerak.github.io/Physics-and-EarthScience-Quiz/)**

</div>

---

## 📊 ภาพรวมคลังข้อสอบ (Content Overview)

คลังข้อสอบรวม **205 ชุด · 9,330 ข้อ** *(แบ่งเป็นชุดข้อสอบทั่วไป 201 ชุด และชุดสอบซ่อม 4 ชุด)*

| สายการเรียน | หมวดหมู่ | จำนวนชุด | หมายเหตุ |
| :--- | :--- | :---: | :--- |
| **ฟิสิกส์ & วิทย์โลก ม.ปลาย** | ฟิสิกส์ ม.4 (`PhysicsM4`) | 53 | รวมชุดสอบซ่อม (`isRemedialOnly`) 4 ชุด |
| | ฟิสิกส์ ม.5 (`PhysicsM5`) | 14 | |
| | ฟิสิกส์ ม.6 (`PhysicsM6`) | 5 | |
| | วิทยาศาสตร์โลกและอวกาศ พื้นฐาน (`EarthSpaceScienceBasic`) | 46 | |
| | วิทยาศาสตร์โลกและอวกาศ เพิ่มเติม (`EarthSpaceScienceAdvance`) | 15 | |
| **สอวน. วิทย์โลก & ดาราศาสตร์** | สอวน. วิทยาศาสตร์โลก (`PosnEarthScience`) | 12 | |
| | สอวน. ดาราศาสตร์ ม.ต้น (`PosnAstroJunior`) | 10 | |
| | สอวน. ดาราศาสตร์ ม.ปลาย (`PosnAstroSenior`) | 12 | |
| | ทบทวนดาราศาสตร์ (`AstronomyReview`) | 12 | |
| | แบบทดสอบท้าทาย สอวน. (`ChallengePOSN`) | 26 | |
| **รวมทั้งหมด** | **10 หมวดหมู่** | **205 ชุด** | **9,330 ข้อ** *(129 ชุดหลักในสาย ม.ปลาย + 72 ชุดในสาย สอวน.)* |

---

## 📸 ตัวอย่างหน้าจอ (Screenshots)

<table>
  <tr>
    <td align="center" width="60%">
      <img src="docs/screenshots/quiz-session.png" alt="หน้าทำข้อสอบพร้อม KaTeX และ Power-ups" width="100%">
      <br><sub><b>หน้าทำข้อสอบ</b> — รองรับสมการ KaTeX, เติมคำตอบตัวเลข, คำใบ้ และแถบ Power-ups</sub>
    </td>
    <td align="center" width="40%" rowspan="2">
      <img src="docs/screenshots/home-mobile.png" alt="หน้าจอมือถือ Responsive" width="82%">
      <br><sub><b>รองรับมือถือ (Mobile Responsive)</b> — หน้าแรกปรับ layout และปุ่มกรองแนวนอนสำหรับ 390px</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="docs/screenshots/quiz-calculator.png" alt="เครื่องคิดเลขวิทยาศาสตร์และแคลคูลัสในตัว" width="100%">
      <br><sub><b>เครื่องคิดเลขวิทยาศาสตร์ในตัว</b> — เศษส่วนซ้อน, DEG/RAD, แก้สมการ, อินทิเกรต และเมมโมรี</sub>
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <img src="docs/screenshots/profile-dashboard.png" alt="หน้าโปรไฟล์ RPG และ Gamification" width="88%">
      <br><sub><b>หน้าโปรไฟล์ RPG & Gamification</b> — 5 แท็บหลัก (หน้าหลัก, Perks, รายงาน, ประวัติ, ร้านค้า) พร้อมภารกิจประจำวัน</sub>
    </td>
  </tr>
</table>

> *หมายเหตุ: ภาพหน้าจอทั้งหมดใช้ข้อมูลตัวอย่างจำลอง (Demo State) ไม่มีข้อมูลส่วนบุคคลของนักเรียนจริง*

---

## ✨ ฟีเจอร์หลัก (Features)

- **การค้นหาและนำทางอัจฉริยะ (Discovery & Navigation)**
  - สลับสายการเรียน **ฟิสิกส์ & วิทย์โลก ม.ปลาย** / **สอวน. วิทย์โลก & ดาราศาสตร์**
  - การ์ด **ทำต่อจากเดิม (Continue Learning)** แสดงชุดที่ค้างล่าสุดพร้อมพาเข้าข้อถัดไปทันที (`action=resume`)
  - ช่อง **Instant Search** (กด `/` เพื่อโฟกัส, `Esc` เพื่อล้าง) กางหมวดหมู่ที่พบอัตโนมัติ พร้อมช่วยตรวจหาข้ามสายวิชาเมื่อไม่พบผลลัพธ์
  - ปุ่มกรองสถานะ (`ทั้งหมด`, `ทำค้างไว้`, `ยังไม่เริ่ม`, `เสร็จแล้ว`) และเมนูแฮมเบอร์เกอร์ที่ดึง 3 ชุดล่าสุดพร้อมลิงก์ทำต่อ
- **ระบบทำข้อสอบ & เครื่องคิดเลขวิทยาศาสตร์ (Quiz Engine & Calculator)**
  - รองรับข้อสอบ **ปรนัย (MCQ)**, **เลือกหลายคำตอบ (Multiple-Select)**, **เติมตัวเลข (Fill-in Number)** และ **ข้อสอบสถานการณ์ (Scenario)**
  - แสดงสมการคณิตศาสตร์/ฟิสิกส์คมชัดด้วย **KaTeX** และโหมด **Light / Dark Mode**
  - ตัวเลือกจับเวลา 3 รูปแบบ (ไม่จับเวลา, จับเวลารวม, จับเวลาต่อข้อ)
  - ไอเทมตัวช่วย (**Power-ups**): สโคปคำตอบ, ขยายเป้า, คูณ XP x2, แก้ตัวใหม่ พร้อม **Combo Fever** และ **ใบเสร็จ XP Breakdown** ท้ายควิซ
  - **เครื่องคิดเลขวิทยาศาสตร์ในตัว**: เศษส่วนซ้อน, สลับ `DEG/RAD`, `S⇔D`, `ENG`, เมมโมรีตัวแปร, แก้สมการ และแคลคูลัส (อนุพันธ์/อินทิเกรตจำกัดเขต)
- **สร้างชุดข้อสอบเอง & แข่งกับเพื่อน (Custom Quiz & Multiplayer)**
  - สร้างแบบทดสอบเองโดยเลือกแยกสัดส่วนโจทย์ทฤษฎี/คำนวณตามตัวชี้วัด พร้อมซิงค์คลังส่วนตัวและประวัติขึ้น Cloud (และข้ามป๊อปอัปถามซ้ำเมื่อกดทำต่อ)
  - ห้องแข่งขันเรียลไทม์สูงสุด **10 คน** พร้อมแชทสด, Heartbeat และ 5 โหมด (Classic, Speed Run, Survival 1/3 ชีวิต, Co-op)
- **โปรไฟล์ RPG, Gamification & กระดานจัดอันดับ 18 หมวด**
  - ค่าพลัง 4 ด้าน, กราฟความสม่ำเสมอ (Heatmap 20 สัปดาห์), Smart Focus แนะนำหัวข้อที่ควรทบทวน
  - **Skill Tree Perks**, เควส 4 ระดับ (รายวัน / รายสัปดาห์ / ราย 2 สัปดาห์ / รายเดือน), **Weekly Boss Raid** รายบุคคล และร้านค้าธีม/ไอเทม
  - กระดานจัดอันดับจัดกลุ่ม 2 ชั้น ใช้ **Standard Competition Rank** และติดตามการเปลี่ยนแปลงอันดับรายวันด้วยตรรกะกลางชุดเดียวกันทั้ง `leaderboard.html` และ `profile.html`
  - **ผสาน XP โหมด Guest อัตโนมัติ** เมื่อล็อกอินบัญชีเดิมบนเครื่องใหม่ พร้อมป้ายสถานะ `ONLINE`/`OFFLINE` และ Retry อัตโนมัติ
- **ระบบคะแนน & เครื่องมือผู้สอน (School & Teacher Tools)**
  - หน้าค้นหาคะแนนรายบุคคล (`scores.html`) และสรุปผลรายภาคเรียน (`summary.html`) จำกัดเฉพาะบัญชีโรงเรียน **`@promma.ac.th`** ทั้งใน UI และกฎฐานข้อมูล **`firestore.rules`**
  - รองรับโหมด **เพื่อนช่วยเช็กงาน (Peer Assist View)** ที่ซ่อนเกรดและคะแนนสอบของเพื่อน พร้อมลิงก์ส่งงาน Microsoft Forms
  - หน้าพรีวิวและสร้างชุดข้อสอบ (`preview-data.html`) พร้อม **Teacher Gate** (ล็อกอินบัญชีผู้สอนหรือรหัสผ่านผู้พัฒนาแบบ SHA-256)
  - ส่งออกข้อสอบเป็นไฟล์ **`.tex` (`lulla.sty`)** เพื่อคอมไพล์เป็น PDF/Word ต่อได้ทันที *(หน้าสาธารณะ `preview.html` ส่งออกเฉพาะข้อสอบเปล่า ส่วนการส่งออกพร้อมเฉลยจำกัดเฉพาะ `preview-data.html`)*

---

## 🛠️ เทคโนโลยีที่ใช้ (Tech Stack)

| ด้าน | เครื่องมือ / ไลบรารี |
| :--- | :--- |
| **Frontend** | Vanilla JavaScript (ES6 Modules), HTML5 |
| **Build Tool** | [Vite 7](https://vitejs.dev/) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) |
| **Backend & Security** | Firebase Authentication & Cloud Firestore (`firestore.rules` ล็อกฟิลด์ `role` และคะแนนนักเรียน) |
| **Math & Charts** | KaTeX, Math.js, Chart.js |
| **Testing** | [Vitest](https://vitest.dev/) (Unit Tests), [Playwright](https://playwright.dev/) (E2E) |
| **CI/CD** | GitHub Actions → GitHub Pages |

---

## 📂 โครงสร้างโปรเจกต์ (Project Structure)

```text
/
├── index.html                  # หน้าแรก (Track Switcher, Continue Learning, Search & Filters)
├── quiz/index.html             # หน้าทำข้อสอบ, Power-ups และเครื่องคิดเลขวิทยาศาสตร์
├── profile.html                # หน้าโปรไฟล์ RPG, Perks, รายงาน, ประวัติ และร้านค้า
├── leaderboard.html            # กระดานจัดอันดับ 18 หมวด (แท็บ 2 ชั้น)
├── scores.html                 # ค้นหาคะแนนรายบุคคลและห้องเรียน (@promma.ac.th)
├── summary.html                # แดชบอร์ดสรุปคะแนนรายภาคเรียน (@promma.ac.th)
├── preview.html                # หน้าพรีวิวชุดข้อสอบสำหรับตรวจสอบการแสดงผล
├── preview-data.html           # เครื่องมือผู้สอน (Quiz Data Hub & Generator + Teacher Gate)
├── about.html                  # หน้าข้อมูลระบบและผู้จัดทำ
├── data/                       # ไฟล์ชุดข้อสอบทั้งหมด (.js) และ quizzes-list.js
├── scripts/                    # โมดูล ES6 (auth-manager, gamification, leaderboard-utils, calculator ฯลฯ)
├── styles/                     # ไฟล์ Tailwind CSS / custom styles
├── public/                     # Static assets (ไอคอน, ภาพประกอบข้อสอบ, components HTML)
├── tests/                      # ชุดทดสอบ Vitest (21 ไฟล์, 187 tests) และ E2E Playwright
├── tools/                      # สคริปต์จัดการข้อมูลข้อสอบและตรวจสอบความถูกต้อง
├── docs/screenshots/           # ภาพหน้าจอประกอบ README.md
├── firestore.rules             # กฎความปลอดภัย Cloud Firestore
├── .github/workflows/deploy.yml# Workflow Build & Deploy ขึ้น GitHub Pages อัตโนมัติ
├── .env.example                # เทมเพลตตัวแปรสภาพแวดล้อม
└── vite.config.js              # การตั้งค่า Multi-page build ของ Vite
```

---

## 🚀 การติดตั้งและใช้งานในเครื่อง (Local Development)

ต้องการ **Node.js** รุ่น LTS (แนะนำ Node 20+)

```bash
# 1. Clone repository
git clone https://github.com/golftaweerak/Physics-and-EarthScience-Quiz.git
cd Physics-and-EarthScience-Quiz

# 2. ติดตั้ง dependencies
npm install

# 3. คัดลอกไฟล์เทมเพลต environment variables แล้วกรอกค่าที่จำเป็น
cp .env.example .env

# 4. รันเซิร์ฟเวอร์พัฒนา (Hot Reload)
npm run dev
```

### ตัวแปรสภาพแวดล้อม (`.env`)

ดูโครงสร้างทั้งหมดได้ใน [`.env.example`](.env.example):

- `VITE_TEACHER_EMAILS` — รายชื่ออีเมลผู้สอน (คั่นด้วย `,`) สำหรับปลดล็อกเครื่องมือผู้สอน
- `VITE_DEV_PASSWORD_HASH` — ค่า SHA-256 (hex ตัวพิมพ์เล็ก) ของรหัสผ่านผู้พัฒนา *(ไม่เก็บรหัสผ่านจริงแบบ plaintext)*
- `SHAREPOINT_LINK_TERM*` — ลิงก์ดาวน์โหลดข้อมูลคะแนนสำหรับสคริปต์ฝั่งเครื่องใน `tools/` *(ไม่ควร commit ไฟล์ `.env` หรือไฟล์คะแนนจริงขึ้น Git)*

### คำสั่งพัฒนาและทดสอบ

```bash
npm run test:run     # รัน Unit Tests ทั้งหมดด้วย Vitest (21 ไฟล์ / 187 tests)
npm run test:e2e     # รันการทดสอบ E2E ด้วย Playwright
npm run build        # สร้าง Production Build ลงโฟลเดอร์ dist/
npm run preview      # ทดสอบรันผลลัพธ์จาก dist/
```

---

## 🌐 การ Deploy และความปลอดภัย

### 1. Deploy เว็บไซต์ขึ้น GitHub Pages (CI/CD อัตโนมัติ)

ทุกครั้งที่ Push โค้ดขึ้น branch `main` ไฟล์ [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) จะทำงานอัตโนมัติ:
1. ติดตั้ง dependencies ด้วย `npm ci`
2. Build โปรเจกต์ด้วย `npm run build` (ดึง `VITE_TEACHER_EMAILS` จาก GitHub Secrets)
3. Deploy โฟลเดอร์ `dist/` ไปยัง branch `gh-pages`

> หมายเหตุ: หากใช้คำสั่ง `npm run ship` บนเครื่องที่เปิด **OneDrive** อาจเจอ `EBUSY: resource busy or locked` ตอนลบโฟลเดอร์ `dist/` หลังจาก push `main` สำเร็จแล้ว — ในกรณีนั้นไม่ต้องรันซ้ำ เพราะ GitHub Actions จะเป็นผู้ build และ deploy ขึ้น `gh-pages` ให้อัตโนมัติอยู่แล้ว

### 2. Deploy กฎความปลอดภัย Firestore

เมื่อแก้ไขไฟล์ [`firestore.rules`](firestore.rules) (เช่น การจำกัดสิทธิ์อ่านคะแนนเฉพาะ `@promma.ac.th` และการห้ามผู้ใช้แก้ไขฟิลด์ `role` ด้วยตัวเอง) ให้รัน:

```bash
firebase deploy --only firestore:rules
```

---

## 🧰 เครื่องมือจัดการข้อมูล (`tools/`)

```bash
npm run update:list             # สแกน data/ และอัปเดต data/quizzes-list.js
npm run validate:duplicates     # ตรวจสอบข้อสอบซ้ำ
npm run validate:subcategories  # ตรวจสอบหมวดหมู่ย่อยและตัวชี้วัด
npm run validate                # รันการตรวจสอบทั้งข้อสอบซ้ำและหมวดหมู่ย่อย
npm run summarize               # สรุปจำนวนข้อสอบแยกตามหมวดหมู่
npm run build:tikz              # คอมไพล์แผนภาพ TikZ/pgfplots ใน tools/tikz/ เป็น SVG/PNG
npm run manage                  # อัปเดตรายการ + ตรวจสอบความถูกต้องครบในคำสั่งเดียว
```

---

## 🧑‍💻 ผู้จัดทำ

- **นายทวีรักษ์ ทูลพุทธา**
- โรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี

## 📄 สัญญาอนุญาต (License)

โปรเจกต์นี้อยู่ภายใต้สัญญาอนุญาตแบบ MIT ดูรายละเอียดได้ที่ไฟล์ [LICENSE](LICENSE)
