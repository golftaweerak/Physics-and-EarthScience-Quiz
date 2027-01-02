/**
 * Shared Simulations & Categories Catalog for Physics & Earth Science Quiz
 * Mirrors the 4 active subject categories and 21 live labs from GGieSimulations.
 * Uses verified PNG artwork under public/assets/icons/ (zero raw custom SVGs).
 */

export const SIM_CATEGORIES = [
  {
    id: 'physics',
    nameTh: 'ฟิสิกส์',
    nameEn: 'Physics',
    scopeTh: 'กลศาสตร์ สมดุลกล งานและพลังงาน โมเมนตัม และเครื่องกลอย่างง่าย',
    color: 'indigo',
    borderClass: 'border-indigo-500',
    icon: './assets/icons/physics.png',
  },
  {
    id: 'astronomy',
    nameTh: 'ดาราศาสตร์',
    nameEn: 'Astronomy',
    scopeTh: 'ทรงกลมท้องฟ้า แผนที่ดาว ดิถีดวงจันทร์ อุปราคา สมบัติของดาวฤกษ์ เอกภพวิทยา และดาวเคราะห์นอกระบบสุริยะกับเขตเอื้อชีวิต',
    color: 'purple',
    borderClass: 'border-purple-500',
    icon: './assets/icons/astronomy.png',
  },
  {
    id: 'geology',
    nameTh: 'ธรณีวิทยา',
    nameEn: 'Geology',
    scopeTh: 'โครงสร้างโลก สมดุลไอโซสตาซี แผ่นธรณีภาค คลื่นไหวสะเทือน แร่ ภูเขาไฟ ลำดับชั้นหิน ธรณีกาล กระบวนการผิวดิน น้ำบาดาล แผนที่ภูมิประเทศ แผนที่ธรณีวิทยา ปิโตรเลียม ถ่านหิน และทรัพยากรธรณี',
    color: 'amber',
    borderClass: 'border-amber-500',
    icon: './assets/icons/geology.png',
  },
  {
    id: 'meteorology',
    nameTh: 'อุตุนิยมวิทยา',
    nameEn: 'Meteorology',
    scopeTh: 'การหมุนเวียนอากาศ สมดุลพลังงาน แผนที่อากาศ เสถียรภาพ เมฆ และพายุ',
    color: 'teal',
    borderClass: 'border-teal-500',
    icon: './assets/icons/meteorology.png',
  },
];

export const SIM_CATALOG = [
  {
    id: 'mechanical-equilibrium',
    slug: 'mechanical-equilibrium',
    labKey: 'mechanical-equilibrium',
    category: 'physics',
    gradeLevel: 'ม.4',
    titleTh: 'สมดุลกล',
    shortTitleTh: 'สมดุลกล',
    titleEn: 'Mechanical Equilibrium Lab',
    descriptionTh: 'จำลองสมดุลแรงพบกันและทฤษฎีบทลามี คานยึดลวดและคานยื่นบนจุดรองรับ บันไดพิงกำแพง และวัตถุไถลกับล้มคว่ำ พร้อมแผนภาพ 2 มิติ (Diagram) และ FBD',
    topics: ['สมดุลแรง & ลามี', 'โมเมนต์ & คานยื่น', 'บันไดพิงกำแพง', 'ไถล vs ล้มคว่ำ'],
    keywords: ['ม.4', 'ฟิสิกส์ ม.4', 'บทที่ 4', 'สมดุล', 'สมดุลกล', 'โมเมนต์', 'คาน', 'บันได', 'ลามี', 'แรงตึงเชือก', 'ศูนย์ถ่วง', 'ล้มคว่ำ'],
    standaloneUrl: 'https://golftaweerak.github.io/mechanical-equilibrium/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/equilibrium.png',
  },
  {
    id: 'simple-machines',
    slug: 'simple-machines',
    labKey: 'simple-machines',
    category: 'physics',
    gradeLevel: 'ม.4',
    titleTh: 'เครื่องกลอย่างง่าย',
    shortTitleTh: 'เครื่องกลอย่างง่าย',
    titleEn: 'Simple Machines Lab',
    descriptionTh: 'จำลองคาน 3 อันดับ ระบบรอกเดี่ยวและรอกพวง พื้นเอียง ลิ่ม ล้อและเพลา และสกรูแม่แรงพร้อมแผนภาพ 2 มิติ (Diagram), FBD และโหมดเทียบคู่',
    topics: ['คาน & โมเมนต์', 'รอกพวง 2–4 เส้น', 'พื้นเอียง & ลิ่ม', 'ล้อเพลา & สกรูแม่แรง'],
    keywords: ['ม.4', 'ฟิสิกส์ ม.4', 'บทที่ 4', 'บทที่ 5', 'สมดุลกล', 'รอก', 'คาน', 'คานงัด', 'ลิ่ม', 'สกรู', 'พื้นเอียง', 'ล้อและเพลา', 'โมเมนต์', 'ได้เปรียบเชิงกล'],
    standaloneUrl: 'https://golftaweerak.github.io/simple-machines/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/weight.png',
  },
  {
    id: 'momentum-collisions',
    slug: 'momentum-collisions',
    labKey: 'momentum-collisions',
    category: 'physics',
    gradeLevel: 'ม.4',
    titleTh: 'โมเมนตัมและการชน',
    shortTitleTh: 'โมเมนตัม & การชน',
    titleEn: 'Momentum & Collisions Lab',
    descriptionTh: 'จำลองแรงดล โซนยุบตัว รางลมแอร์แทร็ก การดีดตัวแยกส่วน ชน 2 มิติมุมฉาก เปลลูกตุ้มนิวตันโครเมียม และลูกตุ้มขีปนศาสตร์',
    topics: ['แรงดล & โซนยุบตัว', 'การชน 1D & ระเบิด', 'ชน 2D & เปลนิวตัน', 'ลูกตุ้มขีปนศาสตร์'],
    keywords: ['ม.4', 'ฟิสิกส์ ม.4', 'บทที่ 6', 'โมเมนตัม', 'การชน', 'แรงดล', 'การดล', 'ชนยืดหยุ่น', 'ระเบิด', 'ลูกตุ้ม'],
    standaloneUrl: 'https://golftaweerak.github.io/momentum-collisions/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/newtons-cradle.png',
  },
  {
    id: 'work-and-energy',
    slug: 'work-and-energy',
    labKey: 'work-and-energy',
    category: 'physics',
    gradeLevel: 'ม.4',
    titleTh: 'งานและพลังงาน',
    shortTitleTh: 'งาน & พลังงาน',
    titleEn: 'Work & Energy Lab',
    descriptionTh: 'จำลองงานจากแรงทำมุม พื้นที่ใต้กราฟ F(x) สปริงและพื้นเอียงฝืด รางโค้งห่วงตีลังกา 2.5R และมอเตอร์กว้านพร้อมแผนภาพ 2 มิติ (Diagram) และ FBD',
    topics: ['งาน & กราฟ F-x', 'สปริง & พื้นเอียง', 'ห่วงตีลังกา 2.5R', 'กำลัง & มอเตอร์กว้าน'],
    keywords: ['ม.4', 'ฟิสิกส์ ม.4', 'บทที่ 5', 'งาน', 'พลังงาน', 'พลังงานจลน์', 'พลังงานศักย์', 'สปริง', 'อนุรักษ์พลังงาน', 'กำลัง', 'มอเตอร์'],
    standaloneUrl: 'https://golftaweerak.github.io/work-and-energy/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/kinetic-energy.png',
  },
  {
    id: 'planisphere',
    slug: 'planisphere',
    labKey: 'planisphere',
    category: 'astronomy',
    gradeLevel: 'ม.4–ม.6',
    titleTh: 'แผนที่ดาวหมุนจำลอง (15°N)',
    shortTitleTh: 'แผนที่ดาวหมุน',
    titleEn: 'Interactive Planisphere',
    descriptionTh: 'ฝึกตั้งวัน-เวลาค้นหากลุ่มดาว ระบบพิกัดขอบฟ้า โหมดไฟฉายสีแดงดูดาวภาคสนาม และโจทย์ฝึกหมุนแผ่นดาว',
    topics: ['แผนที่ดาว 15°N', 'พิกัดขอบฟ้า', 'โหมดไฟฉายแดง', 'แบบฝึกหัด'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ดูดาว', 'แผนที่ดาว', 'กลุ่มดาว', 'ทิศ', 'มุมเงย', 'มุมทิศ', 'ท้องฟ้า'],
    standaloneUrl: 'https://golftaweerak.github.io/planisphere/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/constellation.png',
  },
  {
    id: 'spherical',
    slug: 'spherical-astronomy',
    labKey: 'SphericalAstronomy',
    category: 'astronomy',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'ทรงกลมท้องฟ้า',
    shortTitleTh: 'ทรงกลมท้องฟ้า',
    titleEn: 'Spherical Astronomy',
    descriptionTh: 'จำลองทรงกลมท้องฟ้าเต็มลูกและโดมขอบฟ้า พิกัดศูนย์สูตร-ขอบฟ้า แผนที่ดาว 2 มิติ โหมดล่าดาวเหนือพร้อมสเกลวัดมุมเงย 10° และสามเหลี่ยมทรงกลม P–Z–X',
    topics: ['พิกัดศูนย์สูตร–ขอบฟ้า', 'โดมขอบฟ้า', 'ล่าดาวเหนือ & สเกล 10°', 'P–Z–X'],
    keywords: ['ม.6', 'สอวน', 'ทรงกลมฟ้า', 'ทรงกลมท้องฟ้า', 'พิกัดฟ้า', 'ไรต์แอสเซนชัน', 'เดคลิเนชัน', 'สุริยวิถี', 'ล่าดาวเหนือ', 'ดาวเหนือ', 'หมีใหญ่', 'จระเข้', 'ค้างคาว', 'สเกล 10 องศา', 'วัดละติจูด'],
    standaloneUrl: 'https://golftaweerak.github.io/SphericalAstronomy/',
    totalMissions: 10,
    status: 'live',
    icon: './assets/icons/space.png',
  },
  {
    id: 'stellar',
    slug: 'stellar-properties',
    labKey: 'stellar-properties',
    category: 'astronomy',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'สมบัติของดาวฤกษ์ & แผนภาพ H–R',
    shortTitleTh: 'สมบัติของดาวฤกษ์',
    titleEn: 'Stellar Properties Lab',
    descriptionTh: 'สำรวจอุณหภูมิยังผล รัศมี กำลังส่องสว่าง กราฟวัตถุดำเทียบ 3 ดวงและฟลักซ์ผิว วิวัฒนาการดาวตามมวลตั้งต้น ดาวคู่ และโชติมาตรตามมาตรฐาน IAU 2015',
    topics: ['แผนภาพ H–R & วิวัฒนาการ', 'วัตถุดำ 3 ดวง & ฟลักซ์', 'ดาวคู่', 'ระยะทาง & โชติมาตร'],
    keywords: ['ม.6', 'สอวน', 'ดาวฤกษ์', 'สีดาว', 'อุณหภูมิดาว', 'ความสว่าง', 'โชติมาตร', 'สเปกตรัม', 'hr', 'h-r', 'ดาวยักษ์ใหญ่แดง', 'ดาวแคระน้ำตาล', 'เนบิวลาดาวเคราะห์', 'ดาวนิวตรอน', 'หลุมดำ', 'ซูเปอร์โนวา', 'ฟลักซ์', 'วิวัฒนาการดาว'],
    standaloneUrl: 'https://golftaweerak.github.io/stellar-properties/',
    totalMissions: 18,
    status: 'live',
    icon: './assets/icons/star.png',
  },
  {
    id: 'lunar-phases',
    slug: 'lunar-phases',
    labKey: 'lunar-phases',
    category: 'astronomy',
    gradeLevel: 'ม.4–ม.6',
    titleTh: 'ดิถีดวงจันทร์และอุปราคา',
    shortTitleTh: 'ดิถี & อุปราคา',
    titleEn: 'Lunar Phases & Eclipses Lab',
    descriptionTh: 'จำลองวงโคจรดวงจันทร์ ข้างขึ้น–ข้างแรมไทย สุริยุปราคา จันทรุปราคา ระนาบโหนด 5.1° และท้องฟ้าผู้สังเกตบนโลก',
    topics: ['ข้างขึ้น–ข้างแรมไทย', 'สุริยุปราคา & จันทรุปราคา', 'ระนาบโหนด 5.1°', 'Tidal Locking'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ดวงจันทร์', 'ข้างขึ้น', 'ข้างแรม', 'วันเพ็ญ', 'จันทร์ดับ', 'สุริยุปราคา', 'จันทรุปราคา', 'คราส', 'น้ำขึ้นน้ำลง'],
    standaloneUrl: 'https://golftaweerak.github.io/lunar-phases/',
    totalMissions: 5,
    status: 'live',
    icon: './assets/icons/planets.png',
  },
  {
    id: 'planetary-motion',
    slug: 'planetary-motion',
    labKey: 'planetary-motion',
    category: 'astronomy',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'วงโคจรดาวเคราะห์ ฤดูกาล และระบบเวลา',
    shortTitleTh: 'วงโคจรดาวเคราะห์',
    titleEn: 'Planetary Motion, Seasons & Time Lab',
    descriptionTh: 'จำลองแกนโลกขนาน 23.44° ฤดูกาล วันสุริยคติ–ดาราคติ การส่ายแกนโลก 25,772 ปี มุมห่างดาวเคราะห์ การเคลื่อนที่ถอยหลังปรากฏ กฎเคปเลอร์ 3 ข้อ และวงโคจรถ่ายโอนโฮมันน์',
    topics: ['แกนขนาน & ฤดูกาล', 'เวลา & ส่ายแกนโลก', 'มุมห่าง & ถอยหลังปรากฏ', 'เคปเลอร์ & โฮมันน์'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'วงโคจร', 'ฤดูกาล', 'แกนโลกเอียง', 'ส่ายแกนโลก', 'วันดาราคติ', 'วันสุริยคติ', 'มุมห่าง', 'คาบซินอดิก', 'ถอยหลัง', 'เคปเลอร์', 'โฮมันน์', 'เขตเอื้อชีวิต'],
    standaloneUrl: 'https://golftaweerak.github.io/planetary-motion/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/solar-system.png',
  },
  {
    id: 'celestial-mechanics',
    slug: 'celestial-mechanics',
    labKey: 'celestial-mechanics',
    category: 'astronomy',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'กลศาสตร์ท้องฟ้าและพลศาสตร์วงโคจร',
    shortTitleTh: 'กลศาสตร์ท้องฟ้า',
    titleEn: 'Celestial Mechanics & Orbital Dynamics Lab',
    descriptionTh: 'จำลองภาคตัดกรวย ความเร็วหลุดพ้น หลุมศักย์ยังผล ระบบสองมวล องค์ประกอบวงโคจร 6 ตัว จุดลากรองจ์ ขีดจำกัดโรช ดาวเทียมค้างฟ้า และการเหวี่ยงตัวด้วยความโน้มถ่วง',
    topics: ['ภาคตัดกรวย & วิเรียล', 'สองมวล & องค์ประกอบ 6 ตัว', 'ลากรองจ์ L1–L5 & โรช', 'GEO & เหวี่ยงตัว'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'กลศาสตร์ท้องฟ้า', 'ภาคตัดกรวย', 'ความเร็วหลุดพ้น', 'หลุมศักย์', 'วิเรียล', 'จุดศูนย์กลางมวล', 'ลากรองจ์', 'ขีดจำกัดโรช', 'แรงไทดัล', 'ค้างฟ้า', 'GEO', 'ดาวเทียม', 'เหวี่ยงตัว'],
    standaloneUrl: 'https://golftaweerak.github.io/celestial-mechanics/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/space-exploration.png',
  },
  {
    id: 'galaxies-cosmology',
    slug: 'galaxies-cosmology',
    labKey: 'galaxies-cosmology',
    category: 'astronomy',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'กาแล็กซีและเอกภพวิทยา',
    shortTitleTh: 'เอกภพวิทยา',
    titleEn: 'Galaxies & Cosmology Lab',
    descriptionTh: 'จำลองแผนภาพส้อมเสียงฮับเบิล ทางช้างเผือก SBbc กลดสสารมืด (Halo) การขยายตัวไร้ศูนย์กลาง กฎฮับเบิล–เลอแมทร์ เส้นเวลาบิกแบง แผนที่ CMB ความโค้งอวกาศ และสมการฟรีดแมนน์ ΛCDM',
    topics: ['ส้อมเสียงฮับเบิล & สสารมืด', 'กฎฮับเบิล & เลื่อนทางแดง', 'เส้นเวลา & CMB', 'ความโค้ง & ฟรีดแมนน์'],
    keywords: ['ม.6', 'สอวน', 'กาแล็กซี', 'ส้อมเสียงฮับเบิล', 'ทางช้างเผือก', 'สสารมืด', 'กฎฮับเบิล', 'เลื่อนทางแดง', 'redshift', 'บิกแบง', 'CMB', 'ไมโครเวฟพื้นหลัง', 'พลังงานมืด', 'ฟรีดแมนน์', 'ΛCDM', 'ความโค้ง'],
    standaloneUrl: 'https://golftaweerak.github.io/galaxies-cosmology/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/galaxy (1).png',
  },
  {
    id: 'exoplanets',
    slug: 'exoplanets',
    labKey: 'exoplanets',
    category: 'astronomy',
    gradeLevel: 'ม.5–ม.6 / สอวน.',
    titleTh: 'ดาวเคราะห์นอกระบบสุริยะ การค้นพบ และเขตเอื้อชีวิต',
    shortTitleTh: 'ดาวเคราะห์นอกระบบ',
    titleEn: 'Exoplanets, Detection & Habitable Zone',
    descriptionTh: 'จำลองการผ่านหน้า การมืดขอบดาว นักสืบ TTV และกราฟ O−C ความเร็วแนวเล็งดอปเพลอร์ เขตเอื้อชีวิตหลายสเปกตรัม M/K/G/F โครงสร้างภายในดาวผ่าซีก และโคโรนากราฟถ่ายภาพโดยตรง',
    topics: ['ผ่านหน้า & TTV O−C', 'ดอปเพลอร์ & จุดศูนย์กลางมวล', 'เขตเอื้อชีวิต M/K/G/F', 'มวล–รัศมี & โคโรนากราฟ'],
    keywords: ['ม.5', 'ม.6', 'สอวน', 'ดาวเคราะห์นอกระบบ', 'exoplanet', 'ผ่านหน้า', 'transit', 'TTV', 'O−C', 'ดอปเพลอร์', 'ความเร็วแนวเล็ง', 'radial velocity', 'เขตเอื้อชีวิต', 'habitable zone', 'TRAPPIST', 'Kepler', '51 Pegasi', 'โคโรนากราฟ', 'coronagraph', 'ดวงจันทร์บริวาร', 'มวล-รัศมี', 'เรือนกระจก'],
    standaloneUrl: 'https://golftaweerak.github.io/exoplanets/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/planets.png',
  },
  {
    id: 'plate-tectonics',
    slug: 'plate-tectonics',
    labKey: 'plate-tectonics',
    category: 'geology',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'ธรณีแปรสัณฐานและคลื่นไหวสะเทือน',
    shortTitleTh: 'ธรณีแปรสัณฐาน',
    titleEn: 'Plate Tectonics & Seismic Waves Lab',
    descriptionTh: 'จำลองโครงสร้างโลกตามองค์ประกอบเคมีและสมบัติเชิงกล สมดุลไอโซสตาซีแอร์รี การพาความร้อน สันเขากลางสมุทรและแถบแม่เหล็ก เขตมุดตัว รอยเลื่อนและสึนามิ การหาตำแหน่งสามสถานี และเขตอับคลื่น P–S',
    topics: ['โครงสร้างโลก & ไอโซสตาซี', 'สันเขา & เขตมุดตัว', 'รอยเลื่อน & สึนามิ', 'คลื่น P–S & เขตอับคลื่น'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ธรณีวิทยา', 'โครงสร้างโลก', 'ไอโซสตาซี', 'แอร์รี', 'แผ่นธรณี', 'ธรณีแปรสัณฐาน', 'การพาความร้อน', 'สันเขากลางสมุทร', 'แถบแม่เหล็ก', 'เขตมุดตัว', 'เบนิออฟ', 'หิมาลัย', 'รอยเลื่อน', 'แผ่นดินไหว', 'สึนามิ', 'คลื่นไหวสะเทือน', 'คลื่น P', 'คลื่น S', 'เขตอับคลื่น'],
    standaloneUrl: 'https://golftaweerak.github.io/plate-tectonics/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/plate.png',
  },
  {
    id: 'rocks-and-minerals',
    slug: 'rocks-and-minerals',
    labKey: 'rocks-and-minerals',
    category: 'geology',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'แร่ ภูเขาไฟ และวัฏจักรหิน',
    shortTitleTh: 'แร่และวัฏจักรหิน',
    titleEn: 'Rocks, Minerals & Volcanism Lab',
    descriptionTh: 'จำลองระบบผลึก 6 ระบบ โครงสร้างซิลิเกต SiO₄⁴⁻ มาตราความแข็งโมส์ สีผงแร่และการทดสอบกรด อนุกรมปฏิกิริยาของโบเวน เนื้อหินอัคนี ความหนืดแมกมาและภูเขาไฟ 3 ชนิด หินอัคนีแทรกซอน การคัดขนาดและอัดแน่นตะกอน การแปรสภาพ P–T และวัฏจักรหิน',
    topics: ['ระบบผลึก & ซิลิเกต', 'ความแข็งโมส์ & โบเวน', 'ภูเขาไฟ & พลูตอน', 'หินตะกอน แปร & วัฏจักรหิน'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ธรณีวิทยา', 'แร่', 'ระบบผลึก', 'ซิลิเกต', 'ความแข็งโมส์', 'สีผงแร่', 'แนวแตกเรียบ', 'โบเวน', 'หินอัคนี', 'หินแกรนิต', 'หินบะซอลต์', 'ออบซิเดียน', 'พัมมิซ', 'ภูเขาไฟ', 'แมกมา', 'ความหนืด', 'พลูตอน', 'บาโธลิธ', 'แลกโคลิธ', 'หินตะกอน', 'หินแปร', 'ริ้วขนาน', 'วัฏจักรหิน'],
    standaloneUrl: 'https://golftaweerak.github.io/rocks-and-minerals/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/volcano.png',
  },
  {
    id: 'stratigraphy-geologic-time',
    slug: 'stratigraphy-geologic-time',
    labKey: 'stratigraphy-geologic-time',
    category: 'geology',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'ลำดับชั้นหิน ซากดึกดำบรรพ์ และธรณีกาล',
    shortTitleTh: 'ลำดับชั้นหินและธรณีกาล',
    titleEn: 'Stratigraphy, Paleontology & Geologic Time Lab',
    descriptionTh: 'จำลองกฎลำดับชั้นหินและการตัดขวาง รอยชั้นไม่ต่อเนื่อง 3 รูปแบบ ซากดึกดำบรรพ์ดัชนีและการเทียบสัมพันธ์ กฎของวอลเทอร์ ครึ่งชีวิตกัมมันตรังสี การคั่นอายุและเส้นไอโซครอน ชั้นหินคดโค้ง และเกลียวธรณีกาล 4,540 ล้านปี',
    topics: ['ลำดับชั้นหิน & รอยชั้นไม่ต่อเนื่อง', 'ฟอสซิลดัชนี & กฎวอลเทอร์', 'ครึ่งชีวิต & เส้นไอโซครอน', 'ชั้นหินคดโค้ง & ธรณีกาล'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ธรณีวิทยา', 'ลำดับชั้นหิน', 'การตัดขวาง', 'พนังหินอัคนี', 'พนังแทรกชั้น', 'ขอบอบความร้อน', 'รอยชั้นไม่ต่อเนื่อง', 'ซากดึกดำบรรพ์ดัชนี', 'ไตรโลไบต์', 'แอมโมไนต์', 'นัมมูไลต์', 'การเทียบสัมพันธ์', 'กฎของวอลเทอร์', 'น้ำทะเลรุก', 'น้ำทะเลถอย', 'ครึ่งชีวิต', 'กัมมันตรังสี', 'คาร์บอน-14', 'ยูเรเนียม', 'ไอโซครอน', 'ชั้นหินคดโค้ง', 'ประทุนคว่ำ', 'ประทุนหงาย', 'โดม', 'แอ่ง', 'มุมเท', 'ธรณีกาล', 'พรีแคมเบรียน', 'พาลีโอโซอิก', 'มีโซโซอิก', 'ซีโนโซอิก', 'อาร์คีออปเทอริกซ์', 'สูญพันธุ์'],
    standaloneUrl: 'https://golftaweerak.github.io/stratigraphy-geologic-time/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/geologic time.png',
  },
  {
    id: 'surface-processes-groundwater',
    slug: 'surface-processes-groundwater',
    labKey: 'surface-processes-groundwater',
    category: 'geology',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'กระบวนการผิวดิน น้ำบาดาล และธรณีพิบัติภัย',
    shortTitleTh: 'กระบวนการผิวดิน & น้ำบาดาล',
    titleEn: 'Surface Processes, Groundwater & Geohazards Lab',
    descriptionTh: 'จำลองการผุพังตามภูมิอากาศ ชั้นหน้าตัดดิน O–A–E–B–C–R แม่น้ำโค้งตวัดและทะเลสาบรูปแอก กระแสน้ำเลียบชายฝั่งและรอดักทราย กฎของดาร์ซีและบ่อน้ำพุบาดาล กรวยน้ำลดและน้ำเค็มรุก ถ้ำหินปูนและหลุมยุบ และเสถียรภาพลาดเขา',
    topics: ['การผุพัง & ชั้นดิน O–R', 'ทางน้ำโค้งตวัด & ชายฝั่ง', 'ดาร์ซี & น้ำเค็มรุก', 'คาร์สต์ หลุมยุบ & ดินถล่ม'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ธรณีวิทยา', 'การผุพัง', 'ผุพังอยู่กับที่', 'น้ำแข็งแทรก', 'ไฮโดรไลซิส', 'คาร์บอเนชัน', 'ชั้นดิน', 'หน้าตัดดิน', 'แม่น้ำโค้งตวัด', 'ทะเลสาบรูปแอก', 'ฮูลสตรอม', 'กระแสน้ำเลียบชายฝั่ง', 'รอดักทราย', 'จะงอยทราย', 'สันดอนเชื่อมเกาะ', 'น้ำบาดาล', 'ชั้นหินอุ้มน้ำ', 'ชั้นหินทึบน้ำ', 'กฎของดาร์ซี', 'น้ำพุบาดาล', 'กรวยน้ำลด', 'น้ำเค็มรุก', 'ไกเบน', 'แผ่นดินทรุด', 'คาร์สต์', 'ถ้ำหินปูน', 'หินงอก', 'หินย้อย', 'หลุมยุบ', 'ดินถล่ม', 'เสถียรภาพลาดเขา'],
    standaloneUrl: 'https://golftaweerak.github.io/surface-processes-groundwater/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/flow.png',
  },
  {
    id: 'topographic-geologic-maps',
    slug: 'topographic-geologic-maps',
    labKey: 'topographic-geologic-maps',
    category: 'geology',
    gradeLevel: 'ม.4–ม.6 / สอวน.',
    titleTh: 'แผนที่ภูมิประเทศ แผนที่ธรณีวิทยา และทรัพยากรธรณี',
    shortTitleTh: 'แผนที่และทรัพยากรธรณี',
    titleEn: 'Topographic Maps, Geologic Maps & Geo-Resources Lab',
    descriptionTh: 'จำลองเส้นชั้นความสูงและภาพตัดขวาง A–B แนวระดับและมุมเทปรากฏ กฎตัว V กับชั้นหินคดโค้ง โครงสร้างกักเก็บปิโตรเลียม 4 รูปแบบ บันทึกหลุมเจาะรังสีแกมมาและความต้านทานไฟฟ้า การเกิดถ่านหิน 5 ระดับ และแหล่งแร่กับพลังงานความร้อนใต้พิภพ',
    topics: ['เส้นชั้นความสูง & ภาพตัด A–B', 'Strike & Dip & กฎตัว V', 'แหล่งปิโตรเลียม & Well Log', 'ถ่านหิน & ทรัพยากรธรณี'],
    keywords: ['ม.4', 'ม.5', 'ม.6', 'สอวน', 'ธรณีวิทยา', 'แผนที่ภูมิประเทศ', 'เส้นชั้นความสูง', 'เส้นดัชนี', 'ช่วงห่างเส้นชั้นความสูง', 'ภาพตัดขวาง', 'แอ่งยุบตัว', 'สันเขา', 'มาตราส่วน', 'แผนที่ธรณีวิทยา', 'แนวระดับ', 'มุมเท', 'มุมเทจริง', 'มุมเทปรากฏ', 'strike', 'dip', 'กฎตัว V', 'กฎตัววี', 'ปิโตรเลียม', 'น้ำมันดิบ', 'แก๊สธรรมชาติ', 'หินต้นกำเนิด', 'หินอุ้มปิโตรเลียม', 'หินปิดกั้น', 'กับดักปิโตรเลียม', 'โดมเกลือ', 'หลุมเจาะ', 'well log', 'รังสีแกมมา', 'ความต้านทานไฟฟ้า', 'หินน้ำมัน', 'ถ่านหิน', 'พีต', 'ลิกไนต์', 'ซับบิทูมินัส', 'บิทูมินัส', 'แอนทราไซต์', 'ทรัพยากรธรณี', 'สินแร่', 'ไฮโดรเทอร์มอล', 'ลานแร่', 'ความร้อนใต้พิภพ'],
    standaloneUrl: 'https://golftaweerak.github.io/topographic-geologic-maps/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/geology2.png',
  },
  {
    id: 'atmospheric-circulation',
    slug: 'atmospheric-circulation',
    labKey: 'atmospheric-circulation',
    category: 'meteorology',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'การหมุนเวียนอากาศและกระแสน้ำ',
    shortTitleTh: 'การหมุนเวียนอากาศ',
    titleEn: 'Atmospheric Circulation & Ocean Currents',
    descriptionTh: 'สำรวจรังสีดวงอาทิตย์ เขตภูมิอากาศเคิปเปน แรงเกิดลม 4 แรง การหมุนเวียนอากาศ 3 เซลล์ กระแสน้ำมหาสมุทร และปรากฏการณ์เอลนีโญ–ลานีญา',
    topics: ['รังสี & อัลบีโด', 'ความกดอากาศ & ลม', '3 เซลล์ & ITCZ', 'กระแสน้ำ & ENSO'],
    keywords: ['ม.6', 'สอวน', 'ลม', 'ลมค้า', 'ลมมรสุม', 'กระแสน้ำ', 'เอลนีโญ', 'ลานีญา', 'ความกดอากาศ', 'โคริโอลิส', 'ภูมิอากาศ'],
    standaloneUrl: 'https://golftaweerak.github.io/atmospheric-circulation/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/wind.png',
  },
  {
    id: 'climate-change-energy',
    slug: 'climate-change-energy',
    labKey: 'climate-change-energy',
    category: 'meteorology',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'สมดุลพลังงานและการเปลี่ยนแปลงภูมิอากาศ',
    shortTitleTh: 'สมดุลพลังงานโลก',
    titleEn: 'Earth Energy Budget & Climate Change',
    descriptionTh: 'สำรวจงบประมาณพลังงานโลก 100 หน่วย ปรากฏการณ์เรือนกระจก วัฏจักรมิลานโควิตช์ ภูเขาไฟระเบิด วงจรป้อนกลับภูมิอากาศ และฉากทัศน์ระดับน้ำทะเล',
    topics: ['งบประมาณพลังงาน 100 หน่วย', 'วัฏจักรมิลานโควิตช์', 'วงจรป้อนกลับภูมิอากาศ', 'ฉากทัศน์ SSP & ระดับน้ำ'],
    keywords: ['ม.6', 'สอวน', 'โลกร้อน', 'ภาวะโลกร้อน', 'เรือนกระจก', 'แก๊สเรือนกระจก', 'สมดุลพลังงาน', 'ระดับน้ำทะเล', 'ภูมิอากาศเปลี่ยนแปลง'],
    standaloneUrl: 'https://golftaweerak.github.io/climate-change-energy/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/climate.png',
  },
  {
    id: 'meteorological-info',
    slug: 'meteorological-info',
    labKey: 'meteorological-info',
    category: 'meteorology',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'ข้อมูลสารสนเทศทางอุตุนิยมวิทยาและแผนที่อากาศ',
    shortTitleTh: 'สารสนเทศอุตุนิยมวิทยา',
    titleEn: 'Meteorological Information & Synoptic Weather Maps',
    descriptionTh: 'สำรวจเรดาร์ตรวจอากาศ dBZ ภาพดาวเทียม VIS/IR/WV สัญลักษณ์สถานีตรวจอากาศ WMO การลากเส้นไอโซบาร์ แนวปะทะอากาศ และแผนที่อากาศผิวพื้น',
    topics: ['เรดาร์ dBZ & ดาวเทียม', 'สถานีตรวจอากาศ WMO', 'มวลอากาศ & แนวปะทะ', 'แผนที่อากาศ & พายุ'],
    keywords: ['ม.6', 'สอวน', 'พยากรณ์อากาศ', 'แผนที่อากาศ', 'เรดาร์ฝน', 'ดาวเทียมอากาศ', 'แนวปะทะอากาศ', 'ไอโซบาร์', 'พายุหมุน'],
    standaloneUrl: 'https://golftaweerak.github.io/meteorological-info/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/meteorology2.png',
  },
  {
    id: 'atmospheric-stability-clouds',
    slug: 'atmospheric-stability-clouds',
    labKey: 'atmospheric-stability-clouds',
    category: 'meteorology',
    gradeLevel: 'ม.6 / สอวน.',
    titleTh: 'ความชื้น เสถียรภาพอากาศ เมฆ และพายุฝนฟ้าคะนอง',
    shortTitleTh: 'เสถียรภาพอากาศ & เมฆ',
    titleEn: 'Atmospheric Stability, Clouds & Severe Storms',
    descriptionTh: 'สำรวจความชื้นสัมพัทธ์ จุดน้ำค้าง การยกตัวแบบอะเดียแบติก (DALR/SALR) เสถียรภาพอากาศ 4 สภาวะ (CAPE/CIN) ชั้นอุณหภูมิผกผันกับฝุ่น PM2.5 เมฆ 10 สกุล และพายุฝนฟ้าคะนอง',
    topics: ['ความชื้น & DALR/SALR', 'เสถียรภาพ & PM2.5', 'เมฆ 10 สกุล & เบอร์เจอรอง', 'พายุ 3 ระยะ & ทอร์นาโด'],
    keywords: ['ม.5', 'ม.6', 'สอวน', 'เมฆ', 'เมฆฝน', 'ฝน', 'ฝนฟ้าคะนอง', 'ฟ้าผ่า', 'ลูกเห็บ', 'พายุฝน', 'พายุ', 'ทอร์นาโด', 'ความชื้น', 'pm2.5', 'ฝุ่น'],
    standaloneUrl: 'https://golftaweerak.github.io/atmospheric-stability-clouds/',
    totalMissions: 8,
    status: 'live',
    icon: './assets/icons/temperature.png',
  },
];

/**
 * Physics labs whose `?embed=1` iframe must always open in the 2D Diagram view (0 WebGL).
 * Verified against GGieSimulations share/sim-bridge.js: `view` accepts '3d' | 'diagram' | 'compare'.
 */
export const DIAGRAM_EMBED_CATEGORIES = new Set(['physics']);

/**
 * Canonical lab slugs grouped by subject category (used for mastery badges & progress summaries).
 */
export const SIM_CATEGORY_LAB_SLUGS = Object.freeze({
  physics: Object.freeze(['mechanical-equilibrium', 'simple-machines', 'momentum-collisions', 'work-and-energy']),
  astronomy: Object.freeze(['planisphere', 'spherical-astronomy', 'stellar-properties', 'lunar-phases', 'planetary-motion', 'celestial-mechanics', 'galaxies-cosmology', 'exoplanets']),
  geology: Object.freeze(['plate-tectonics', 'rocks-and-minerals', 'stratigraphy-geologic-time', 'surface-processes-groundwater', 'topographic-geologic-maps']),
  meteorology: Object.freeze([
    'atmospheric-circulation',
    'climate-change-energy',
    'meteorological-info',
    'atmospheric-stability-clouds',
  ]),
});

/**
 * Returns the canonical lab slugs belonging to a subject category.
 * @param {string} categoryId
 * @returns {string[]}
 */
export function getCanonicalLabSlugsByCategory(categoryId) {
  const list = SIM_CATEGORY_LAB_SLUGS[categoryId];
  return Array.isArray(list) ? [...list] : [];
}

/**
 * Resolves a catalog asset path (e.g. './assets/icons/x.png') against Vite's BASE_URL,
 * so icons load identically from root pages (simulations.html) and subdirectories (quiz/index.html).
 * @param {string} relPath
 * @returns {string}
 */
export function resolveSimAsset(relPath) {
  if (!relPath || typeof relPath !== 'string') return '';
  if (/^(?:[a-z]+:)?\/\//i.test(relPath) || relPath.startsWith('data:')) return relPath;
  let base = '/';
  try {
    base = (import.meta.env && import.meta.env.BASE_URL) || '/';
  } catch {
    base = '/';
  }
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${relPath.replace(/^\.?\//, '')}`;
}

/**
 * Returns the category metadata matching an id, or null if not found.
 * @param {string} id
 */
export function getSimCategoryById(id) {
  return SIM_CATEGORIES.find((cat) => cat.id === id) || null;
}

/**
 * Returns simulations belonging to a category ('all' or falsy returns all).
 * @param {string} categoryId
 */
export function getSimsByCategory(categoryId = 'all') {
  if (!categoryId || categoryId === 'all') return [...SIM_CATALOG];
  return SIM_CATALOG.filter((sim) => sim.category === categoryId);
}

/**
 * Finds a simulation entry by id, slug, or labKey (case-insensitive exact match fallback).
 * Always preserves exact canonical standaloneUrl casing (e.g. SphericalAstronomy).
 * @param {string} key
 */
export function findSimByKey(key) {
  if (!key || typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (!trimmed) return null;
  const exact = SIM_CATALOG.find(
    (sim) => sim.id === trimmed || sim.slug === trimmed || sim.labKey === trimmed
  );
  if (exact) return exact;
  const lower = trimmed.toLowerCase();
  return (
    SIM_CATALOG.find(
      (sim) =>
        sim.id.toLowerCase() === lower ||
        sim.slug.toLowerCase() === lower ||
        sim.labKey.toLowerCase() === lower
    ) || null
  );
}

/**
 * Filters the simulation catalog by search query and optional category ID.
 * Searches across Thai/English titles, description, topics, and category names.
 * @param {string} query
 * @param {string} [categoryId='all']
 */
export function filterSimCatalog(query = '', categoryId = 'all') {
  const normalized = String(query || '').trim().toLowerCase();
  return SIM_CATALOG.filter((sim) => {
    if (categoryId && categoryId !== 'all' && sim.category !== categoryId) {
      return false;
    }
    if (!normalized) return true;
    const cat = getSimCategoryById(sim.category);
    const haystack = [
      sim.titleTh,
      sim.shortTitleTh,
      sim.titleEn,
      sim.descriptionTh,
      sim.labKey,
      sim.slug,
      sim.gradeLevel || '',
      ...(Array.isArray(sim.topics) ? sim.topics : []),
      ...(Array.isArray(sim.keywords) ? sim.keywords : []),
      cat?.nameTh || '',
      cat?.nameEn || '',
      cat?.scopeTh || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}
