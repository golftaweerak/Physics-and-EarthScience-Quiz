/**
 * @fileoverview ชุดข้อสอบซ่อมกลางภาค วิชา สอวน.ดาราศาสตร์ ม.2 (ว22217)
 * @id junior_midterm_m2-re1
 * @description สอวน. ดาราศาสตร์ ม.2 (ว22217) สอบซ่อมกลางภาค - ข้อกา 60 ข้อ + เติมตัวเลข 60 ข้อ รวม 120 ข้อ (กฎฮับเบิล, วัตถุดำ/สเตฟาน–โบลต์ซมันน์, พารัลแลกซ์/กำลังสองผกผัน, โชติมาตร, แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และดาวเหนือ)
 * @version 1.0.0
 */

const MAIN_CATEGORY = "POSN_Astronomy";
const SPECIFIC_TOPIC = "ซ่อมกลางภาค สอวน.ดาราศาสตร์ ม.2";

const STELLAR_SIM_LINK = "<br><a href=\"https://golftaweerak.github.io/stellar-properties/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"underline font-semibold text-blue-600 dark:text-cyan-400\">ทดลองต่อในซิมมูเลชัน: สมบัติของดาวฤกษ์ & แผนภาพ H–R</a>";
const SPHERICAL_SIM_LINK = "<br><a href=\"https://golftaweerak.github.io/SphericalAstronomy/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"underline font-semibold text-blue-600 dark:text-cyan-400\">ทดลองต่อในซิมมูเลชัน: ทรงกลมท้องฟ้า 3 มิติ</a>";
const PLANISPHERE_SIM_LINK = "<br><a href=\"https://golftaweerak.github.io/planisphere/\" target=\"_blank\" rel=\"noopener noreferrer\" class=\"underline font-semibold text-blue-600 dark:text-cyan-400\">ทดลองต่อในซิมมูเลชัน: แผนที่ดาวหมุนจำลอง (15°N)</a>";

export const quizItems = [
  // =========================================================================
  // กลุ่มที่ 1: กฎของฮับเบิลและเอกภพวิทยา (ข้อ 1 - 12)
  // =========================================================================
  {
    "number": 1,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "จากกราฟความสัมพันธ์ระหว่างความเร็วถอยห่าง (\\(v\\)) กับระยะทางจากโลก (\\(d\\)) ของกาแล็กซี 4 แห่ง (\\(G_1\\)–\\(G_4\\)) ดังรูป จงคำนวณค่าคงที่ฮับเบิล (\\(H_0\\)) จากความชันของเส้นตรง (ตอบเป็นจำนวนเต็ม ในหน่วย km/(s·Mpc))<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hubble1.png' alt='กราฟความเร็วถอยห่างกับระยะทางของกาแล็กซี 4 แห่ง' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 65,
    "unit": "km/(s·Mpc)",
    "hint": "ใช้กฎของฮับเบิล \\(v = H_0 d\\) แล้วหาความชัน \\(H_0 = \\frac{\\Delta v}{\\Delta d}\\) จากจุดบนเส้นตรง",
    "explanation": "จากกราฟ เลือกจุด \\((100,\\,6{,}500)\\) และ \\((400,\\,26{,}000)\\) จะได้ความชัน \\(H_0 = \\frac{26{,}000 - 6{,}500}{400 - 100} = \\frac{19{,}500}{300} = 65\\text{ km/(s}\\cdot\\text{Mpc)}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 2,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "ใช้ค่าคงที่ฮับเบิลจากกราฟกาแล็กซี 4 แห่งดังรูป หากนักดาราศาสตร์พบกาแล็กซีใหม่ถอยห่างจากโลกด้วยความเร็ว \\(32{,}500\\text{ km/s}\\) กาแล็กซีนี้จะอยู่ห่างจากโลกกี่เมกะพาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย Mpc)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hubble1.png' alt='กราฟความเร็วถอยห่างกับระยะทางของกาแล็กซี 4 แห่ง' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 500,
    "unit": "Mpc",
    "hint": "หา \\(H_0\\) จากกราฟก่อน แล้วแทนลงใน \\(d = \\frac{v}{H_0}\\)",
    "explanation": "จากกราฟได้ \\(H_0 = \\frac{6{,}500}{100} = 65\\text{ km/(s}\\cdot\\text{Mpc)}\\) ดังนั้นระยะทาง \\(d = \\frac{v}{H_0} = \\frac{32{,}500}{65} = 500\\text{ Mpc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 3,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กำหนดค่าคงที่ฮับเบิล \\(H_0 = 72\\text{ km/(s}\\cdot\\text{Mpc)}\\) กาแล็กซีที่อยู่ห่างจากโลก \\(150\\text{ Mpc}\\) จะเคลื่อนที่ถอยห่างจากโลกด้วยความเร็วเท่าใด (ตอบเป็นจำนวนเต็ม ในหน่วย km/s)",
    "answer": 10800,
    "unit": "km/s",
    "hint": "ใช้กฎของฮับเบิล \\(v = H_0 d\\)",
    "explanation": "จาก \\(v = H_0 d = 72 \\times 150 = 10{,}800\\text{ km/s}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 4,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กำหนดค่าคงที่ฮับเบิล \\(H_0 = 68\\text{ km/(s}\\cdot\\text{Mpc)}\\) หากวัดความเร็วถอยห่างของกาแล็กซีแห่งหนึ่งได้ \\(17{,}000\\text{ km/s}\\) จงหาระยะทางจากโลกถึงกาแล็กซีนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย Mpc)",
    "answer": 250,
    "unit": "Mpc",
    "hint": "จัดรูปสมการ \\(v = H_0 d\\) เป็น \\(d = \\frac{v}{H_0}\\)",
    "explanation": "จาก \\(d = \\frac{v}{H_0} = \\frac{17{,}000}{68} = 250\\text{ Mpc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 5,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซี A อยู่ห่างจากโลก \\(120\\text{ Mpc}\\) และกาแล็กซี B อยู่ห่างจากโลก \\(420\\text{ Mpc}\\) ภายใต้กฎของฮับเบิล (\\(z \\propto v \\propto d\\)) การเลื่อนทางแดง (Redshift) ของกาแล็กซี B เป็นกี่เท่าของกาแล็กซี A (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)",
    "answer": 3.5,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "สำหรับเอกภพที่ขยายตัวสม่ำเสมอในช่วงความเร็วไม่สูงมาก อัตราส่วน \\(\\frac{z_B}{z_A} = \\frac{d_B}{d_A}\\)",
    "explanation": "เนื่องจาก \\(v = H_0 d\\) และ \\(z \\approx \\frac{v}{c}\\) จึงได้ \\(\\frac{z_B}{z_A} = \\frac{d_B}{d_A} = \\frac{420}{120} = 3.5\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 6,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซี X, Y และ Z เรียงตัวในแนวเส้นตรง โดย X และ Z อยู่คนละฝั่งของ Y และห่างจาก Y เป็นระยะ \\(80\\text{ Mpc}\\) และ \\(140\\text{ Mpc}\\) ตามลำดับ หาก \\(H_0 = 75\\text{ km/(s}\\cdot\\text{Mpc)}\\) ผู้สังเกตบนกาแล็กซี X จะเห็นกาแล็กซี Z ถอยห่างด้วยความเร็วเท่าใด (ตอบเป็นจำนวนเต็ม ในหน่วย km/s)",
    "answer": 16500,
    "unit": "km/s",
    "hint": "หาระยะทางระหว่าง X กับ Z ก่อน (อยู่คนละฝั่งของ Y จึงนำระยะมาบวกกัน) แล้วคูณด้วย \\(H_0\\)",
    "explanation": "ระยะห่างระหว่าง X และ Z คือ \\(d_{XZ} = 80 + 140 = 220\\text{ Mpc}\\) ตามกฎของฮับเบิลทุกผู้สังเกตเห็นกาแล็กซีอื่นถอยห่างจึงได้ \\(v = H_0 d_{XZ} = 75 \\times 220 = 16{,}500\\text{ km/s}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 7,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซี X, Y และ Z เรียงตัวในแนวเส้นตรง โดย X และ Z อยู่ฝั่งเดียวกันของ Y และห่างจาก Y เป็นระยะ \\(90\\text{ Mpc}\\) และ \\(240\\text{ Mpc}\\) ตามลำดับ หาก \\(H_0 = 70\\text{ km/(s}\\cdot\\text{Mpc)}\\) ผู้สังเกตบนกาแล็กซี X จะเห็นกาแล็กซี Z ถอยห่างด้วยความเร็วเท่าใด (ตอบเป็นจำนวนเต็ม ในหน่วย km/s)",
    "answer": 10500,
    "unit": "km/s",
    "hint": "X และ Z อยู่ฝั่งเดียวกันของ Y จึงหาระยะห่าง \\(d_{XZ} = |d_{YZ} - d_{YX}|\\) แล้วใช้ \\(v = H_0 d_{XZ}\\)",
    "explanation": "ระยะห่างระหว่าง X กับ Z คือ \\(d_{XZ} = 240 - 90 = 150\\text{ Mpc}\\) ดังนั้น \\(v = 70 \\times 150 = 10{,}500\\text{ km/s}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 8,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซีแห่งหนึ่งมีค่าการเลื่อนทางแดง \\(z = 0.04\\) (กำหนดอัตราเร็วแสง \\(c = 3 \\times 10^5\\text{ km/s}\\) และใช้สมการ \\(v = cz\\)) จงหาความเร็วถอยห่างของกาแล็กซีนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย km/s)",
    "answer": 12000,
    "unit": "km/s",
    "hint": "แทนค่า \\(c = 3 \\times 10^5\\text{ km/s}\\) และ \\(z = 0.04\\) ลงใน \\(v = cz\\)",
    "explanation": "จาก \\(v = cz = (3 \\times 10^5)(0.04) = 12{,}000\\text{ km/s}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 9,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซีแห่งหนึ่งมีค่าการเลื่อนทางแดง \\(z = 0.06\\) หากกำหนด \\(c = 3 \\times 10^5\\text{ km/s}\\) และ \\(H_0 = 75\\text{ km/(s}\\cdot\\text{Mpc)}\\) จงหาระยะทางจากโลกถึงกาแล็กซีนี้โดยใช้ \\(v = cz = H_0 d\\) (ตอบเป็นจำนวนเต็ม ในหน่วย Mpc)",
    "answer": 240,
    "unit": "Mpc",
    "hint": "หา \\(v = cz\\) ก่อน แล้วนำมาหารด้วย \\(H_0\\) เพื่อหาระยะทาง \\(d\\)",
    "explanation": "ความเร็วถอยห่าง \\(v = (3 \\times 10^5)(0.06) = 18{,}000\\text{ km/s}\\) ดังนั้น \\(d = \\frac{v}{H_0} = \\frac{18{,}000}{75} = 240\\text{ Mpc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 10,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซี P มีการเลื่อนทางแดงมากกว่ากาแล็กซี Q เป็น \\(4.5\\) เท่า หากกาแล็กซี Q อยู่ห่างจากโลก \\(80\\text{ Mpc}\\) กาแล็กซี P จะอยู่ห่างจากโลกกี่เมกะพาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย Mpc)",
    "answer": 360,
    "unit": "Mpc",
    "hint": "ใช้ความสัมพันธ์สัดส่วนตรง \\(\\frac{d_P}{d_Q} = \\frac{z_P}{z_Q}\\)",
    "explanation": "จาก \\(d_P = d_Q \\times \\frac{z_P}{z_Q} = 80 \\times 4.5 = 360\\text{ Mpc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 11,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "จากกราฟเปรียบเทียบความเร็วถอยห่างกับระยะทางของเอกภพจำลอง P และ Q ดังรูป จงหาอัตราส่วนค่าคงที่ฮับเบิล \\(\\frac{H_P}{H_Q}\\) (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hubble2.png' alt='กราฟเปรียบเทียบความสัมพันธ์ระหว่างความเร็วถอยห่างและระยะทางของเอกภพ P และ Q' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 1.6,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "อ่านค่า \\(v\\) ของทั้งสองเอกภพที่ระยะ \\(d = 200\\text{ Mpc}\\) แล้วนำมาหาอัตราส่วน \\(\\frac{H_P}{H_Q} = \\frac{v_P}{v_Q}\\)",
    "explanation": "ที่ \\(d = 200\\text{ Mpc}\\) จะได้ \\(H_P = \\frac{16{,}000}{200} = 80\\text{ km/(s}\\cdot\\text{Mpc)}\\) และ \\(H_Q = \\frac{10{,}000}{200} = 50\\text{ km/(s}\\cdot\\text{Mpc)}\\) ดังนั้น \\(\\frac{H_P}{H_Q} = \\frac{80}{50} = 1.6\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 12,
    "type": "fill-in-number",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "จากกราฟเอกภพจำลอง P และ Q ดังรูป ที่ระยะทาง \\(d = 150\\text{ Mpc}\\) กาแล็กซีในเอกภพ P จะถอยห่างเร็วกว่ากาแล็กซีในเอกภพ Q กี่ km/s (ตอบเป็นจำนวนเต็ม ในหน่วย km/s)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hubble2.png' alt='กราฟเปรียบเทียบความสัมพันธ์ระหว่างความเร็วถอยห่างและระยะทางของเอกภพ P และ Q' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 4500,
    "unit": "km/s",
    "hint": "หา \\(H_P\\) และ \\(H_Q\\) จากกราฟ แล้วคำนวณ \\(v_P - v_Q = (H_P - H_Q) d\\)",
    "explanation": "จากกราฟได้ \\(H_P = 80\\) และ \\(H_Q = 50\\text{ km/(s}\\cdot\\text{Mpc)}\\) ที่ \\(d = 150\\text{ Mpc}\\) จะได้ \\(v_P - v_Q = (80 - 50)(150) = 4{,}500\\text{ km/s}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // กลุ่มที่ 2: การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์ (ข้อ 13 - 24)
  // =========================================================================
  {
    "number": 13,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "จากกราฟการแผ่รังสีวัตถุดำของดาวฤกษ์ A, B และ C ดังรูป จงคำนวณอุณหภูมิพื้นผิวของดาว A (กำหนดกฎของวีน \\(\\lambda_{\\max} \\cdot T = 2.9 \\times 10^{-3}\\text{ m}\\cdot\\text{K}\\) และ \\(1\\text{ nm} = 10^{-9}\\text{ m}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย K)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_blackbody.png' alt='กราฟการแผ่รังสีวัตถุดำของดาว A B และ C' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 10000,
    "unit": "K",
    "hint": "อ่าน \\(\\lambda_{\\max}\\) ของดาว A จากกราฟ แปลงเป็นเมตร แล้วแทนลงใน \\(T = \\frac{2.9 \\times 10^{-3}}{\\lambda_{\\max}}\\)",
    "explanation": "ดาว A มี \\(\\lambda_{\\max} = 290\\text{ nm} = 290 \\times 10^{-9}\\text{ m}\\) ดังนั้น \\(T_A = \\frac{2.9 \\times 10^{-3}}{290 \\times 10^{-9}} = 10{,}000\\text{ K}\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 14,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "จากกราฟการแผ่รังสีวัตถุดำของดาวฤกษ์ A, B และ C ดังรูป ฟลักซ์พลังงานต่อหนึ่งหน่วยพื้นที่ผิว (\\(F = \\sigma T^4\\)) ของดาว A เป็นกี่เท่าของดาว C (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_blackbody.png' alt='กราฟการแผ่รังสีวัตถุดำของดาว A B และ C' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 256,
    "unit": "",
    "hint": "จากกฎของวีน \\(\\frac{T_A}{T_C} = \\frac{\\lambda_{\\max,C}}{\\lambda_{\\max,A}}\\) แล้วนำมายกกำลังสี่",
    "explanation": "จากกราฟ \\(\\frac{T_A}{T_C} = \\frac{1{,}160}{290} = 4\\) ดังนั้น \\(\\frac{F_A}{F_C} = \\left(\\frac{T_A}{T_C}\\right)^4 = 4^4 = 256\\) เท่า." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 15,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ดวงหนึ่งมีอุณหภูมิพื้นผิว \\(5{,}800\\text{ K}\\) จะแผ่รังสีเข้มที่สุดที่ความยาวคลื่น \\(\\lambda_{\\max}\\) กี่นาโนเมตร (กำหนด \\(\\lambda_{\\max}\\cdot T = 2.9 \\times 10^{-3}\\text{ m}\\cdot\\text{K}\\) และ \\(1\\text{ nm} = 10^{-9}\\text{ m}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย nm)",
    "answer": 500,
    "unit": "nm",
    "hint": "ใช้ \\(\\lambda_{\\max} = \\frac{2.9 \\times 10^{-3}}{T}\\) แล้วแปลงเมตรเป็นนาโนเมตร",
    "explanation": "\\(\\lambda_{\\max} = \\frac{2.9 \\times 10^{-3}}{5{,}800} = 5.0 \\times 10^{-7}\\text{ m} = 500\\text{ nm}\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 16,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์สีแดงเข้มดวงหนึ่งแผ่รังสีเข้มที่สุดที่ความยาวคลื่น \\(\\lambda_{\\max} = 1{,}450\\text{ nm}\\) จงคำนวณอุณหภูมิพื้นผิวของดาวดวงนี้ (กำหนด \\(\\lambda_{\\max}\\cdot T = 2.9 \\times 10^{-3}\\text{ m}\\cdot\\text{K}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย K)",
    "answer": 2000,
    "unit": "K",
    "hint": "แปลง \\(1{,}450\\text{ nm}\\) เป็นเมตรก่อน แล้วหาร \\(2.9 \\times 10^{-3}\\)",
    "explanation": "\\(T = \\frac{2.9 \\times 10^{-3}}{1{,}450 \\times 10^{-9}} = 2{,}000\\text{ K}\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 17,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์สีส้มดวงหนึ่งมีค่า \\(\\lambda_{\\max} = 725\\text{ nm}\\) จงคำนวณอุณหภูมิพื้นผิวของดาวดวงนี้ (กำหนด \\(\\lambda_{\\max}\\cdot T = 2.9 \\times 10^{-3}\\text{ m}\\cdot\\text{K}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย K)",
    "answer": 4000,
    "unit": "K",
    "hint": "ใช้สูตร \\(T = \\frac{2.9 \\times 10^6}{\\lambda_{\\max}\\text{ (nm)}}\\)",
    "explanation": "\\(T = \\frac{2.9 \\times 10^{-3}}{725 \\times 10^{-9}} = 4{,}000\\text{ K}\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 18,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ A มีอุณหภูมิพื้นผิว \\(12{,}000\\text{ K}\\) และดาวฤกษ์ B มีอุณหภูมิพื้นผิว \\(4{,}000\\text{ K}\\) ฟลักซ์พลังงานที่แผ่ออกจากพื้นผิวต่อหนึ่งหน่วยพื้นที่ (\\(F\\)) ของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 81,
    "unit": "",
    "hint": "จากกฎสเตฟาน–โบลต์ซมันน์ \\(\\frac{F_A}{F_B} = \\left(\\frac{T_A}{T_B}\\right)^4\\)",
    "explanation": "\\(\\frac{F_A}{F_B} = \\left(\\frac{12{,}000}{4{,}000}\\right)^4 = 3^4 = 81\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 19,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ A มีกำลังส่องสว่างจริงเป็น \\(4\\) เท่า และมีอุณหภูมิพื้นผิวเป็น \\(2\\) เท่าของดาวฤกษ์ B จงหาอัตราส่วนรัศมี \\(\\frac{R_A}{R_B}\\) (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)",
    "answer": 0.5,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "จาก \\(L = 4\\pi R^2 \\sigma T^4\\) จะได้ \\(\\frac{R_A}{R_B} = \\frac{\\sqrt{L_A/L_B}}{(T_A/T_B)^2}\\)",
    "explanation": "\\(\\frac{R_A}{R_B} = \\frac{\\sqrt{4}}{2^2} = \\frac{2}{4} = 0.5\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 20,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ A มีรัศมีเป็น \\(3\\) เท่า และมีอุณหภูมิพื้นผิวเป็น \\(2\\) เท่าของดาวฤกษ์ B กำลังส่องสว่างจริงของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 144,
    "unit": "",
    "hint": "ใช้ \\(\\frac{L_A}{L_B} = \\left(\\frac{R_A}{R_B}\\right)^2 \\left(\\frac{T_A}{T_B}\\right)^4\\)",
    "explanation": "\\(\\frac{L_A}{L_B} = (3)^2 (2)^4 = 9 \\times 16 = 144\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 21,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ A มีกำลังส่องสว่างจริงเป็น \\(256\\) เท่า และมีรัศมีเป็น \\(4\\) เท่าของดาวฤกษ์ B อุณหภูมิพื้นผิวของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 2,
    "unit": "",
    "hint": "หา \\(\\left(\\frac{T_A}{T_B}\\right)^4 = \\frac{L_A/L_B}{(R_A/R_B)^2}\\) แล้วถอดรากที่สี่",
    "explanation": "\\(\\left(\\frac{T_A}{T_B}\\right)^4 = \\frac{256}{4^2} = \\frac{256}{16} = 16\\) ดังนั้น \\(\\frac{T_A}{T_B} = 2\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 22,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวยักษ์แดง A มีกำลังส่องสว่างจริงเป็น \\(16\\) เท่า และมีอุณหภูมิพื้นผิวเป็น \\(0.5\\) เท่าของดาว B รัศมีของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 16,
    "unit": "",
    "hint": "ใช้ \\(\\frac{R_A}{R_B} = \\frac{\\sqrt{L_A/L_B}}{(T_A/T_B)^2}\\)",
    "explanation": "\\(\\frac{R_A}{R_B} = \\frac{\\sqrt{16}}{(0.5)^2} = \\frac{4}{0.25} = 16\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 23,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ A มี \\(\\lambda_{\\max,A} = 300\\text{ nm}\\) ส่วนดาวฤกษ์ B มี \\(\\lambda_{\\max,B} = 600\\text{ nm}\\) หากดาว A มีรัศมีเป็น \\(0.5\\) เท่าของดาว B กำลังส่องสว่างจริงของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 4,
    "unit": "",
    "hint": "หา \\(\\frac{T_A}{T_B}\\) จากกฎของวีนก่อน แล้วนำไปแทนในสมการกำลังส่องสว่าง \\(L \\propto R^2 T^4\\)",
    "explanation": "จากกฎของวีน \\(\\frac{T_A}{T_B} = \\frac{600}{300} = 2\\) ดังนั้น \\(\\frac{L_A}{L_B} = (0.5)^2 (2)^4 = 0.25 \\times 16 = 4\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 24,
    "type": "fill-in-number",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์ดวงหนึ่งมีรัศมีเป็น \\(5\\) เท่าของดวงอาทิตย์ และมีอุณหภูมิพื้นผิวเป็น \\(2\\) เท่าของดวงอาทิตย์ กำลังส่องสว่างจริงของดาวดวงนี้เป็นกี่เท่าของดวงอาทิตย์ (\\(L/L_\\odot\\)) (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 400,
    "unit": "",
    "hint": "ใช้ \\(\\frac{L}{L_\\odot} = \\left(\\frac{R}{R_\\odot}\\right)^2 \\left(\\frac{T}{T_\\odot}\\right)^4\\)",
    "explanation": "\\(\\frac{L}{L_\\odot} = (5)^2 (2)^4 = 25 \\times 16 = 400\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // กลุ่มที่ 3: มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง (ข้อ 25 - 36)
  // =========================================================================
  {
    "number": 25,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีมุมพารัลแลกซ์ \\(p'' = 0.025''\\) ดาวดวงนี้อยู่ห่างจากโลกกี่พาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 40,
    "unit": "pc",
    "hint": "ใช้ความสัมพันธ์ \\(d_{\\text{pc}} = \\frac{1}{p''}\\)",
    "explanation": "\\(d_{\\text{pc}} = \\frac{1}{0.025} = 40\\text{ pc}\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 26,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "กล้องโทรทรรศน์อวกาศวัดมุมพารัลแลกซ์ได้ละเอียดที่สุด \\(0.004''\\) จากวงโคจรโลก กล้องนี้จะวัดระยะทางดาวฤกษ์ได้ไกลที่สุดกี่พาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 250,
    "unit": "pc",
    "hint": "ระยะไกลที่สุดสอดคล้องกับมุมพารัลแลกซ์ที่เล็กที่สุดที่วัดได้ \\(d_{\\max} = \\frac{1}{p''_{\\min}}\\)",
    "explanation": "\\(d_{\\max} = \\frac{1}{0.004} = 250\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 27,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ดวงหนึ่งอยู่ห่างจากโลก \\(125\\text{ pc}\\) เมื่อสังเกตจากวงโคจรโลก ดาวดวงนี้จะมีมุมพารัลแลกซ์กี่พิลิปดา (ตอบเป็นทศนิยม 3 ตำแหน่ง ในหน่วย arcsec)",
    "answer": 0.008,
    "decimalPlaces": 3,
    "tolerance": 0.0005,
    "unit": "arcsec",
    "hint": "จัดรูปสมการเป็น \\(p'' = \\frac{1}{d_{\\text{pc}}}\\)",
    "explanation": "\\(p'' = \\frac{1}{125} = 0.008\\) พิลิปดา (arcsec).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 28,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "กล้องโทรทรรศน์รุ่นใหม่วัดมุมพารัลแลกซ์ได้ละเอียดที่สุด \\(0.001''\\) เทียบกับรุ่นเดิมที่วัดได้ละเอียดที่สุด \\(0.008''\\) กล้องรุ่นใหม่วัดระยะทางดาวฤกษ์ได้ไกลกว่ารุ่นเดิมกี่เท่า (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 8,
    "unit": "",
    "hint": "ระยะทางแปรผกผันกับมุมพารัลแลกซ์ \\(\\frac{d_{\\text{new}}}{d_{\\text{old}}} = \\frac{p''_{\\text{old}}}{p''_{\\text{new}}}\\)",
    "explanation": "\\(\\frac{d_{\\text{new}}}{d_{\\text{old}}} = \\frac{0.008}{0.001} = 8\\) เท่า (จาก \\(1{,}000\\text{ pc}\\) เทียบกับ \\(125\\text{ pc}\\)).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 29,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีมุมพารัลแลกซ์ \\(0.05''\\) จงหาระยะทางจากโลกถึงดาวดวงนี้ในหน่วยปีแสง (กำหนด \\(1\\text{ pc} = 3.26\\text{ ly}\\)) (ตอบเป็นทศนิยม 1 ตำแหน่ง ในหน่วย ly)",
    "answer": 65.2,
    "decimalPlaces": 1,
    "tolerance": 0.1,
    "unit": "ly",
    "hint": "คำนวณระยะทางในหน่วยพาร์เซกก่อน แล้วคูณด้วย \\(3.26\\)",
    "explanation": "\\(d = \\frac{1}{0.05} = 20\\text{ pc}\\) แปลงเป็นปีแสงได้ \\(20 \\times 3.26 = 65.2\\text{ ly}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 30,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ดวงหนึ่งอยู่ห่างจากโลก \\(163\\text{ ly}\\) จงหาระยะทางของดาวดวงนี้ในหน่วยพาร์เซก (กำหนด \\(1\\text{ pc} = 3.26\\text{ ly}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 50,
    "unit": "pc",
    "hint": "หารระยะทางในหน่วยปีแสงด้วย \\(3.26\\)",
    "explanation": "\\(d_{\\text{pc}} = \\frac{163}{3.26} = 50\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 31,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์สองดวงมีความสว่างปรากฏ (\\(B\\)) เท่ากันเมื่อสังเกตจากโลก แต่ดาวดวงที่ 1 อยู่ห่างจากโลกเป็น \\(8\\) เท่าของดาวดวงที่ 2 กำลังส่องสว่างจริง (\\(L\\)) ของดาวดวงที่ 1 เป็นกี่เท่าของดาวดวงที่ 2 (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 64,
    "unit": "",
    "hint": "จาก \\(B = \\frac{L}{4\\pi d^2}\\) เมื่อ \\(B_1 = B_2\\) จะได้ \\(\\frac{L_1}{L_2} = \\left(\\frac{d_1}{d_2}\\right)^2\\)",
    "explanation": "\\(\\frac{L_1}{L_2} = 8^2 = 64\\) เท่า." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 32,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์สองดวงมีกำลังส่องสว่างจริง (\\(L\\)) เท่ากัน แต่ดาวดวงที่ 1 อยู่ห่างจากโลกเป็น \\(5\\) เท่าของดาวดวงที่ 2 ความสว่างปรากฏ (\\(B\\)) ของดาวดวงที่ 2 เป็นกี่เท่าของดาวดวงที่ 1 (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 25,
    "unit": "",
    "hint": "ใช้กฎกำลังสองผกผัน \\(\\frac{B_2}{B_1} = \\left(\\frac{d_1}{d_2}\\right)^2\\)",
    "explanation": "ดาวที่อยู่ใกล้กว่าสว่างปรากฏมากกว่า \\(\\frac{B_2}{B_1} = 5^2 = 25\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 33,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ A และ B มีกำลังส่องสว่างจริงเท่ากัน แต่เมื่อมองจากโลกพบว่าดาว A สว่างปรากฏมากกว่าดาว B อยู่ \\(16\\) เท่า ระยะทางของดาว B เป็นกี่เท่าของดาว A (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 4,
    "unit": "",
    "hint": "จาก \\(\\frac{B_A}{B_B} = \\left(\\frac{d_B}{d_A}\\right)^2\\) ให้ถอดรากที่สอง",
    "explanation": "\\(\\frac{d_B}{d_A} = \\sqrt{16} = 4\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 34,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ A มีกำลังส่องสว่างจริงเป็น \\(18\\) เท่าของดาว B และอยู่ห่างจากโลกเป็น \\(3\\) เท่าของดาว B ความสว่างปรากฏของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 2,
    "unit": "",
    "hint": "ใช้ \\(\\frac{B_A}{B_B} = \\frac{L_A}{L_B} \\left(\\frac{d_B}{d_A}\\right)^2\\)",
    "explanation": "\\(\\frac{B_A}{B_B} = \\frac{18}{3^2} = \\frac{18}{9} = 2\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 35,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ A มีกำลังส่องสว่างจริงเป็น \\(4\\) เท่าของดาว B หากทั้งสองดวงปรากฏสว่างเท่ากันบนท้องฟ้า และดาว B อยู่ห่างจากโลก \\(15\\text{ pc}\\) ดาว A จะอยู่ห่างจากโลกกี่พาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 30,
    "unit": "pc",
    "hint": "เมื่อ \\(B_A = B_B\\) จะได้ \\(\\frac{d_A}{d_B} = \\sqrt{\\frac{L_A}{L_B}}\\)",
    "explanation": "\\(d_A = d_B \\sqrt{\\frac{L_A}{L_B}} = 15 \\times \\sqrt{4} = 30\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 36,
    "type": "fill-in-number",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวฤกษ์ A มีกำลังส่องสว่างจริงเป็น \\(100\\) เท่าของดาว B แต่อยู่ห่างจากโลกเป็น \\(20\\) เท่าของดาว B ความสว่างปรากฏของดาว B เป็นกี่เท่าของดาว A (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 4,
    "unit": "",
    "hint": "คำนวณ \\(\\frac{B_B}{B_A} = \\frac{L_B}{L_A} \\left(\\frac{d_A}{d_B}\\right)^2\\)",
    "explanation": "\\(\\frac{B_B}{B_A} = \\frac{1}{100} \\times 20^2 = \\frac{400}{100} = 4\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // กลุ่มที่ 4: โชติมาตรและโมดูลัสระยะทาง (ข้อ 37 - 48)
  // =========================================================================
  {
    "number": 37,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรปรากฏ \\(m_A = +2.0\\) หากดาวฤกษ์ B มีความสว่างปรากฏน้อยกว่าดาว A อยู่ \\(100\\) เท่า ดาวฤกษ์ B จะมีโชติมาตรปรากฏเท่าใด (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 7,
    "unit": "",
    "hint": "ความสว่างต่างกัน \\(100\\) เท่าเทียบเท่ากับผลต่างโชติมาตร \\(5\\) (ดาวที่สว่างน้อยกว่ามีค่าโชติมาตรสูงกว่า)",
    "explanation": "จาก \\(\\frac{B_A}{B_B} = 2.512^{(m_B - m_A)} = 100\\) จะได้ \\(m_B - m_A = 5\\) ดังนั้น \\(m_B = 2.0 + 5 = +7.0\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 38,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรปรากฏ \\(m_A = +6.5\\) หากดาวฤกษ์ B มีความสว่างปรากฏมากกว่าดาว A อยู่ \\(100\\) เท่า ดาวฤกษ์ B จะมีโชติมาตรปรากฏเท่าใด (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)",
    "answer": 1.5,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "ดาวที่สว่างกว่ามีโชติมาตรน้อยกว่า ผลต่างโชติมาตรสำหรับ \\(100\\) เท่าคือ \\(5\\)",
    "explanation": "ดาว B สว่างกว่าดาว A \\(100\\) เท่า จึงมีโชติมาตรน้อยกว่า \\(5\\) ค่า: \\(m_B = 6.5 - 5 = +1.5\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 39,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรปรากฏ \\(m_A = +1.0\\) และดาวฤกษ์ B มีโชติมาตรปรากฏ \\(m_B = +11.0\\) ความสว่างปรากฏของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 10000,
    "unit": "",
    "hint": "\\(\\Delta m = 10 = 5 + 5\\) ดังนั้นความสว่างต่างกัน \\(100 \\times 100\\) เท่า",
    "explanation": "จาก \\(\\frac{B_A}{B_B} = 2.512^{(11.0 - 1.0)} = 2.512^{10} \\approx 100^2 = 10{,}000\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 40,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรปรากฏ \\(m_A = +3.0\\) และดาวฤกษ์ B มีโชติมาตรปรากฏ \\(m_B = +5.5\\) ความสว่างปรากฏของดาว A เป็นประมาณกี่เท่าของดาว B (ตอบเป็นจำนวนเต็มที่ใกล้เคียงที่สุด ไม่มีหน่วย)",
    "answer": 10,
    "unit": "",
    "hint": "ใช้ \\(\\frac{B_A}{B_B} = 2.512^{(m_B - m_A)} = 2.512^{2.5} = 10^{0.4(2.5)}\\)",
    "explanation": "เนื่องจาก \\(2.512 = 10^{0.4}\\) จึงได้ \\(\\frac{B_A}{B_B} = 10^{0.4 \\times 2.5} = 10^1 = 10\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 41,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรปรากฏ \\(m = +8.0\\) และอยู่ห่างจากโลก \\(100\\text{ pc}\\) จงคำนวณโชติมาตรสัมบูรณ์ (\\(M\\)) ของดาวดวงนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 3,
    "unit": "",
    "hint": "ใช้สมการโมดูลัสระยะทาง \\(m - M = 5\\log_{10}(d_{\\text{pc}}) - 5\\)",
    "explanation": "\\(M = m - 5\\log_{10}(100) + 5 = 8.0 - 5(2) + 5 = +3.0\\)." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 42,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรปรากฏ \\(m = +12.5\\) และอยู่ห่างจากโลก \\(1{,}000\\text{ pc}\\) จงคำนวณโชติมาตรสัมบูรณ์ (\\(M\\)) ของดาวดวงนี้ (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)",
    "answer": 2.5,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "ใช้ \\(M = m - 5\\log_{10}(d_{\\text{pc}}) + 5\\) โดย \\(\\log_{10}(1{,}000) = 3\\)",
    "explanation": "\\(M = 12.5 - 5(3) + 5 = 12.5 - 10 = +2.5\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 43,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรสัมบูรณ์ \\(M = +4.0\\) และอยู่ห่างจากโลก \\(100\\text{ pc}\\) ดาวดวงนี้จะมีโชติมาตรปรากฏ (\\(m\\)) เท่าใด (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 9,
    "unit": "",
    "hint": "ใช้ \\(m = M + 5\\log_{10}(d_{\\text{pc}}) - 5\\)",
    "explanation": "\\(m = 4.0 + 5\\log_{10}(100) - 5 = 4.0 + 10 - 5 = +9.0\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 44,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวยักษ์น้ำเงินดวงหนึ่งมีโชติมาตรสัมบูรณ์ \\(M = -1.5\\) และอยู่ห่างจากโลก \\(10{,}000\\text{ pc}\\) จงคำนวณโชติมาตรปรากฏ (\\(m\\)) ของดาวดวงนี้ (ตอบเป็นทศนิยม 1 ตำแหน่ง ไม่มีหน่วย)",
    "answer": 13.5,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "",
    "hint": "\\(\\log_{10}(10{,}000) = 4\\) แทนลงใน \\(m = M + 5\\log_{10}(d_{\\text{pc}}) - 5\\)",
    "explanation": "\\(m = -1.5 + 5(4) - 5 = -1.5 + 15 = +13.5\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 45,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรปรากฏ \\(m = +7.5\\) และโชติมาตรสัมบูรณ์ \\(M = +2.5\\) ดาวดวงนี้อยู่ห่างจากโลกกี่พาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 100,
    "unit": "pc",
    "hint": "ใช้สมการ \\(d_{\\text{pc}} = 10^{(m - M + 5)/5}\\)",
    "explanation": "\\(d_{\\text{pc}} = 10^{(7.5 - 2.5 + 5)/5} = 10^{10/5} = 10^2 = 100\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 46,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรปรากฏ \\(m = +11.0\\) และโชติมาตรสัมบูรณ์ \\(M = +1.0\\) จงหาระยะทางจากโลกถึงดาวดวงนี้ในหน่วยพาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 1000,
    "unit": "pc",
    "hint": "ใช้ \\(d_{\\text{pc}} = 10^{(m - M + 5)/5}\\)",
    "explanation": "\\(d_{\\text{pc}} = 10^{(11.0 - 1.0 + 5)/5} = 10^{15/5} = 10^3 = 1{,}000\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 47,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ดวงหนึ่งมีโชติมาตรปรากฏ \\(m = +6.0\\) และโชติมาตรสัมบูรณ์ \\(M = +11.0\\) ดาวดวงนี้อยู่ห่างจากโลกกี่พาร์เซก (ตอบเป็นจำนวนเต็ม ในหน่วย pc)",
    "answer": 1,
    "unit": "pc",
    "hint": "แทนค่า \\(m - M\\) ที่มีค่าติดลบลงใน \\(d_{\\text{pc}} = 10^{(m - M + 5)/5}\\)",
    "explanation": "\\(d_{\\text{pc}} = 10^{(6.0 - 11.0 + 5)/5} = 10^0 = 1\\text{ pc}\\).",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 48,
    "type": "fill-in-number",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรสัมบูรณ์ \\(M_A = +0.5\\) และดาวฤกษ์ B มีโชติมาตรสัมบูรณ์ \\(M_B = +5.5\\) กำลังส่องสว่างจริง (\\(L\\)) ของดาว A เป็นกี่เท่าของดาว B (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 100,
    "unit": "",
    "hint": "โชติมาตรสัมบูรณ์เทียบความสว่างที่ระยะเดียวกัน \\(10\\text{ pc}\\) จึงใช้ \\(\\frac{L_A}{L_B} = 2.512^{(M_B - M_A)}\\)",
    "explanation": "\\(M_B - M_A = 5.5 - 0.5 = 5\\) ดังนั้น \\(\\frac{L_A}{L_B} = 2.512^5 \\approx 100\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // กลุ่มที่ 5: แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ (ข้อ 49 - 60)
  // =========================================================================
  {
    "number": 49,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "จากแผนภาพ H–R ดังรูป (กำหนดอุณหภูมิพื้นผิวดวงอาทิตย์ \\(T_\\odot = 6{,}000\\text{ K}\\)) จงหารัศมีของดาว W เทียบกับดวงอาทิตย์ (\\(R_W / R_\\odot\\)) (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 25,
    "unit": "",
    "hint": "อ่าน \\(L_W/L_\\odot\\) และ \\(T_W\\) จากกราฟ แล้วแทนใน \\(\\frac{R_W}{R_\\odot} = \\frac{\\sqrt{L_W/L_\\odot}}{(T_W/T_\\odot)^2}\\)",
    "explanation": "ดาว W มี \\(L_W/L_\\odot = 10^4\\) และ \\(T_W = 12{,}000\\text{ K} = 2 T_\\odot\\) ดังนั้น \\(\\frac{R_W}{R_\\odot} = \\frac{\\sqrt{10^4}}{2^2} = \\frac{100}{4} = 25\\) เท่า." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 50,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "จากแผนภาพ H–R ดังรูป (กำหนด \\(T_\\odot = 6{,}000\\text{ K}\\)) จงหารัศมีของดาว Y เทียบกับดวงอาทิตย์ (\\(R_Y / R_\\odot\\)) (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 40,
    "unit": "",
    "hint": "ดาว Y อยู่ที่ \\(T_Y = 3{,}000\\text{ K}\\) และ \\(L_Y/L_\\odot = 10^2\\) ใช้ \\(\\frac{R_Y}{R_\\odot} = \\frac{\\sqrt{L_Y/L_\\odot}}{(T_Y/T_\\odot)^2}\\)",
    "explanation": "\\(\\frac{T_Y}{T_\\odot} = \\frac{3{,}000}{6{,}000} = 0.5\\) และ \\(L_Y/L_\\odot = 100\\) ดังนั้น \\(\\frac{R_Y}{R_\\odot} = \\frac{\\sqrt{100}}{(0.5)^2} = \\frac{10}{0.25} = 40\\) เท่า." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 51,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "จากแผนภาพ H–R ดังรูป ดาว W และดาว Z มีอุณหภูมิพื้นผิวเท่ากันที่ \\(12{,}000\\text{ K}\\) รัศมีของดาว W เป็นกี่เท่าของดาว Z (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 1000,
    "unit": "",
    "hint": "เมื่ออุณหภูมิเท่ากัน \\(\\frac{R_W}{R_Z} = \\sqrt{\\frac{L_W}{L_Z}}\\)",
    "explanation": "จากกราฟ \\(L_W/L_\\odot = 10^4\\) และ \\(L_Z/L_\\odot = 10^{-2}\\) จึงได้ \\(\\frac{L_W}{L_Z} = 10^6\\) และ \\(\\frac{R_W}{R_Z} = \\sqrt{10^6} = 1{,}000\\) เท่า." + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 52,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "จากแผนภาพ H–R ดังรูป ฟลักซ์พลังงานต่อหนึ่งหน่วยพื้นที่ผิว (\\(F = \\sigma T^4\\)) ของดาว Z เป็นกี่เท่าของดาว X (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 16,
    "unit": "",
    "hint": "อ่านอุณหภูมิ \\(T_Z\\) และ \\(T_X\\) จากแกนนอน แล้วใช้ \\(\\frac{F_Z}{F_X} = \\left(\\frac{T_Z}{T_X}\\right)^4\\)",
    "explanation": "ดาว Z มี \\(T_Z = 12{,}000\\text{ K}\\) และดาว X มี \\(T_X = 6{,}000\\text{ K}\\) ดังนั้น \\(\\frac{F_Z}{F_X} = \\left(\\frac{12{,}000}{6{,}000}\\right)^4 = 2^4 = 16\\) เท่า.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 53,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "กำหนดอายุขัยบนแถบลำดับหลักประมาณจาก \\(\\frac{t}{t_\\odot} = \\frac{M/M_\\odot}{L/L_\\odot}\\) โดย \\(t_\\odot = 10\\) พันล้านปี ดาวฤกษ์ที่มีมวล \\(2M_\\odot\\) และกำลังส่องสว่าง \\(16L_\\odot\\) จะมีอายุขัยบนแถบลำดับหลักกี่พันล้านปี (ตอบเป็นทศนิยม 2 ตำแหน่ง ในหน่วย พันล้านปี)",
    "answer": 1.25,
    "decimalPlaces": 2,
    "tolerance": 0.02,
    "unit": "พันล้านปี",
    "hint": "แทนค่า \\(M/M_\\odot = 2\\), \\(L/L_\\odot = 16\\) และ \\(t_\\odot = 10\\) พันล้านปี",
    "explanation": "\\(t = 10 \\times \\frac{2}{16} = 1.25\\) พันล้านปี.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 54,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ดาวฤกษ์มวล \\(4M_\\odot\\) มีกำลังส่องสว่าง \\(200L_\\odot\\) หากกำหนด \\(t_\\odot = 10\\) พันล้านปี (\\(10{,}000\\) ล้านปี) และ \\(\\frac{t}{t_\\odot} = \\frac{M/M_\\odot}{L/L_\\odot}\\) ดาวดวงนี้จะมีอายุขัยบนแถบลำดับหลักกี่ล้านปี (ตอบเป็นจำนวนเต็ม ในหน่วย ล้านปี)",
    "answer": 200,
    "unit": "ล้านปี",
    "hint": "ใช้ \\(t_\\odot = 10{,}000\\) ล้านปี แล้วคำนวณ \\(t = 10{,}000 \\times \\frac{4}{200}\\)",
    "explanation": "\\(t = 10{,}000 \\times \\frac{4}{200} = 200\\) ล้านปี.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 55,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ดาวแคระแดงดวงหนึ่งมีมวล \\(0.5M_\\odot\\) และกำลังส่องสว่าง \\(0.0625L_\\odot\\) กำหนด \\(t_\\odot = 10\\) พันล้านปี และ \\(\\frac{t}{t_\\odot} = \\frac{M/M_\\odot}{L/L_\\odot}\\) ดาวดวงนี้จะมีอายุขัยบนแถบลำดับหลักกี่พันล้านปี (ตอบเป็นจำนวนเต็ม ในหน่วย พันล้านปี)",
    "answer": 80,
    "unit": "พันล้านปี",
    "hint": "คำนวณอัตราส่วน \\(\\frac{0.5}{0.0625}\\) แล้วคูณด้วย \\(10\\)",
    "explanation": "\\(t = 10 \\times \\frac{0.5}{0.0625} = 10 \\times 8 = 80\\) พันล้านปี.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 56,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ดาวฤกษ์มวลมาก \\(10M_\\odot\\) มีกำลังส่องสว่าง \\(10{,}000L_\\odot\\) หากกำหนด \\(t_\\odot = 10{,}000\\) ล้านปี และ \\(\\frac{t}{t_\\odot} = \\frac{M/M_\\odot}{L/L_\\odot}\\) ดาวดวงนี้จะอยู่ในแถบลำดับหลักได้กี่ล้านปี (ตอบเป็นจำนวนเต็ม ในหน่วย ล้านปี)",
    "answer": 10,
    "unit": "ล้านปี",
    "hint": "แทนค่าลงใน \\(t = t_\\odot \\times \\frac{M/M_\\odot}{L/L_\\odot}\\)",
    "explanation": "\\(t = 10{,}000 \\times \\frac{10}{10{,}000} = 10\\) ล้านปี.",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 57,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "นักเดินเรือในซีกโลกเหนือวัดมุมเงยดาวเหนือได้ \\(28^\\circ\\) เหนือขอบฟ้าทิศเหนือ จากนั้นแล่นเรือตรงไปทางทิศเหนืออีก \\(14^\\circ\\) ของละติจูด มุมเงยดาวเหนือที่วัดได้ใหม่จะเท่ากับกี่องศา (ตอบเป็นจำนวนเต็ม ในหน่วย องศา)",
    "answer": 42,
    "unit": "องศา",
    "hint": "ในซีกโลกเหนือ มุมเงยของดาวเหนือมีค่าเท่ากับละติจูดของผู้สังเกต (\\(\\text{Alt}_{\\text{Polaris}} = \\phi_N\\))",
    "explanation": "เมื่อเดินทางไปทางทิศเหนือ \\(14^\\circ\\) ละติจูดเพิ่มขึ้นจาก \\(28^\\circ\\text{N}\\) เป็น \\(28^\\circ + 14^\\circ = 42^\\circ\\text{N}\\) ดังนั้นมุมเงยดาวเหนือจึงเพิ่มขึ้นเป็น \\(42^\\circ\\)." + SPHERICAL_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 58,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "นักเดินทางเริ่มต้นที่ละติจูด \\(38^\\circ\\text{N}\\) และเดินทางลงทางทิศใต้จนกระทั่งวัดมุมเงยของดาวเหนือได้ \\(19^\\circ\\) เหนือขอบฟ้าทิศเหนือ นักเดินทางผู้นี้เดินทางมาแล้วกี่องศาของละติจูด (ตอบเป็นจำนวนเต็ม ในหน่วย องศา)",
    "answer": 19,
    "unit": "องศา",
    "hint": "หาผลต่างระหว่างละติจูดเริ่มต้นกับมุมเงยดาวเหนือสุดท้าย",
    "explanation": "มุมเงยดาวเหนือสุดท้าย \\(19^\\circ\\) หมายถึงอยู่ละติจูด \\(19^\\circ\\text{N}\\) ดังนั้นเดินทางลงใต้มาแล้ว \\(38^\\circ - 19^\\circ = 19^\\circ\\)." + SPHERICAL_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 59,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "จากแผนที่ท้องฟ้าทิศเหนือดังรูป ใช้สเกล \\(10^\\circ\\) ในภาพประมาณค่าละติจูดของผู้สังเกตการณ์ (ในซีกโลกเหนือ) ได้กี่องศา (ตอบเป็นจำนวนเต็ม ในหน่วย องศา)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_polaris.png' alt='แผนที่ท้องฟ้าทิศเหนือแสดงกลุ่มดาวหมีใหญ่ กลุ่มดาวค้างคาว ดาวเหนือ และสเกล 10 องศา' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 30,
    "unit": "องศา",
    "hint": "วัดระยะแนวดิ่งจากจุด N บนเส้นขอบฟ้าถึงดาวเหนือเทียบกับสเกล \\(10^\\circ\\) ในภาพ",
    "explanation": "ดาวเหนืออยู่สูงจากจุด N บนเส้นขอบฟ้าเท่ากับ \\(3\\) ช่วงสเกล \\(10^\\circ\\) จึงมีมุมเงยประมาณ \\(30^\\circ\\) และผู้สังเกตอยู่ที่ละติจูดประมาณ \\(30^\\circ\\text{N}\\)." + PLANISPHERE_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 60,
    "type": "fill-in-number",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ผู้สังเกตในแผนที่ท้องฟ้าทิศเหนือดังรูปอยู่ที่ละติจูด \\(30^\\circ\\text{N}\\) หากผู้สังเกตเดินทางลงใต้ไปยังจังหวัดเชียงใหม่ (ละติจูด \\(18.8^\\circ\\text{N}\\)) มุมเงยของดาวเหนือจะลดลงจากเดิมกี่องศา (ตอบเป็นทศนิยม 1 ตำแหน่ง ในหน่วย องศา)<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_polaris.png' alt='แผนที่ท้องฟ้าทิศเหนือแสดงกลุ่มดาวหมีใหญ่ กลุ่มดาวค้างคาว ดาวเหนือ และสเกล 10 องศา' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 11.2,
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "unit": "องศา",
    "hint": "หามุมเงยดาวเหนือเดิมจากภาพ แล้วลบด้วยละติจูด \\(18.8^\\circ\\text{N}\\)",
    "explanation": "จากภาพ มุมเงยดาวเหนือเดิมคือ \\(30.0^\\circ\\) เมื่อไปอยู่ที่เชียงใหม่ (\\(18.8^\\circ\\text{N}\\)) มุมเงยดาวเหนือจะลดลง \\(30.0^\\circ - 18.8^\\circ = 11.2^\\circ\\)." + PLANISPHERE_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // ตอนที่ 2 (ข้อกา ทฤษฎี): กลุ่มที่ 1 กฎของฮับเบิลและเอกภพวิทยา (ข้อ 61 - 72)
  // =========================================================================
  {
    "number": 61,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "ก่อนยุคการรวมตัวของอะตอม เหตุใดแสงจึงไม่สามารถเดินทางอย่างอิสระในเอกภพได้",
    "options": [
      "โฟตอนกระเจิงกับอิเล็กตรอนอิสระอยู่ตลอดเวลา",
      "โฟตอนถูกอะตอมไฮโดรเจนเป็นกลางดูดกลืนทั้งหมด",
      "โฟตอนยังไม่เกิดขึ้นจนกระทั่งมีกาแล็กซีแรก",
      "โฟตอนถูกแรงโน้มถ่วงของหลุมดำดึงไว้ทั้งหมด"
    ],
    "answer": "โฟตอนกระเจิงกับอิเล็กตรอนอิสระอยู่ตลอดเวลา",
    "explanation": "ก่อนยุคการรวมตัวของอะตอม เอกภพมีสภาพเป็นพลาสมาที่เต็มไปด้วยโปรตอนและอิเล็กตรอนอิสระ โฟตอนจึงชนและกระเจิงกับอิเล็กตรอนอิสระอยู่ตลอดเวลา (Thomson scattering) ทำให้เอกภพทึบแสง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 62,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "ข้อใดเรียงลำดับเหตุการณ์ในเอกภพยุคแรกเริ่มจากก่อนไปหลังได้ถูกต้อง",
    "options": [
      "เกิดอะตอมเป็นกลาง → เกิดนิวเคลียสฮีเลียม → เกิดโปรตอน",
      "เกิดโปรตอนและนิวตรอน → เกิดนิวเคลียสฮีเลียม → เกิดอะตอมเป็นกลาง",
      "เกิดนิวเคลียสฮีเลียม → เกิดโปรตอน → เกิดอะตอมเป็นกลาง",
      "เกิดโปรตอนและนิวตรอน → เกิดอะตอมเป็นกลาง → เกิดนิวเคลียสฮีเลียม"
    ],
    "answer": "เกิดโปรตอนและนิวตรอน → เกิดนิวเคลียสฮีเลียม → เกิดอะตอมเป็นกลาง",
    "explanation": "หลังบิกแบงควาร์กรวมตัวเป็นโปรตอนและนิวตรอนก่อน จากนั้นราว 3 นาทีจึงเกิดนิวเคลียสฮีเลียม และราว 380,000 ปีจึงเย็นพอให้อิเล็กตรอนรวมกับโปรตอนเป็นอะตอมไฮโดรเจนที่เป็นกลาง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 63,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "รังสีไมโครเวฟพื้นหลังของเอกภพ (CMB) ในปัจจุบันมีความยาวคลื่นต่างจากยุคแรกเริ่มอย่างไร",
    "options": [
      "ความยาวคลื่นสั้นลงมากเพราะเอกภพหดตัวลง",
      "ความยาวคลื่นเท่าเดิมแต่ความเข้มแสงลดลงเท่านั้น",
      "ความยาวคลื่นยาวขึ้นมากเพราะอวกาศขยายตัว",
      "ความยาวคลื่นสั้นลงมากเพราะพลังงานเพิ่มขึ้น"
    ],
    "answer": "ความยาวคลื่นยาวขึ้นมากเพราะอวกาศขยายตัว",
    "explanation": "เมื่ออวกาศขยายตัว ความยาวคลื่นของรังสีพื้นหลังจึงถูกยืดออก (cosmological redshift) จากช่วงแสงที่ตามองเห็นและอินฟราเรดใกล้ในอดีต กลายเป็นคลื่นไมโครเวฟในปัจจุบัน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 64,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "การสังเกตพบว่ากาแล็กซีที่อยู่ไกลออกไปถอยห่างเร็วขึ้นบ่งชี้ข้อใดเกี่ยวกับศูนย์กลางการขยายตัว",
    "options": [
      "โลกเป็นจุดศูนย์กลางของการขยายตัวของเอกภพ",
      "ดวงอาทิตย์เป็นจุดศูนย์กลางของการขยายตัว",
      "กาแล็กซีแอนดรอเมดาเป็นจุดศูนย์กลางเอกภพ",
      "ไม่มีจุดศูนย์กลางเพราะอวกาศขยายตัวทุกหนแห่ง"
    ],
    "answer": "ไม่มีจุดศูนย์กลางเพราะอวกาศขยายตัวทุกหนแห่ง",
    "explanation": "ตามกฎของฮับเบิลและหลักการเอกภพวิทยา อวกาศขยายตัวออกสม่ำเสมอทุกจุด ทำให้ผู้สังเกตบนกาแล็กซีใด ๆ ก็เห็นกาแล็กซีอื่นถอยห่างออกหมด ไม่มีจุดศูนย์กลางพิเศษ",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 65,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "บนกราฟความเร็วถอยห่าง (\\(v\\)) เทียบกับระยะทาง (\\(d\\)) ความชันของเส้นตรงแทนปริมาณใด",
    "options": [
      "ค่าคงที่ฮับเบิลซึ่งบอกอัตราขยายตัวเอกภพ",
      "ความหนาแน่นมวลเฉลี่ยของกาแล็กซีทั้งหมด",
      "อุณหภูมิพื้นผิวเฉลี่ยของดาวฤกษ์ในกาแล็กซี",
      "อัตราเร็วแสงในสุญญากาศเมื่อเทียบกับเวลา"
    ],
    "answer": "ค่าคงที่ฮับเบิลซึ่งบอกอัตราขยายตัวเอกภพ",
    "explanation": "จากสมการ \\(v = H_0 d\\) เมื่อเขียนกราฟ \\(v\\) บนแกนตั้งและ \\(d\\) บนแกนนอน ความชันของเส้นตรงคือค่าคงที่ฮับเบิล \\(H_0\\) ซึ่งบ่งบอกอัตราการขยายตัวของเอกภพ",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 66,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "เอกภพจำลองสองแห่งมีค่าคงที่ฮับเบิลต่างกัน โดย \\(H_P > H_Q\\) ข้อใดสรุปได้ถูกต้อง",
    "options": [
      "เอกภพ P มีเส้นกราฟชันน้อยกว่าเอกภพ Q",
      "ที่ระยะเท่ากันกาแล็กซีใน P ถอยห่างเร็วกว่า",
      "ที่ระยะเท่ากันกาแล็กซีใน Q ถอยห่างเร็วกว่า",
      "เอกภพทั้งสองมีการขยายตัวด้วยอัตราเท่ากัน"
    ],
    "answer": "ที่ระยะเท่ากันกาแล็กซีใน P ถอยห่างเร็วกว่า",
    "explanation": "เมื่อ \\(H_P > H_Q\\) เส้นกราฟ \\(v\\)–\\(d\\) ของเอกภพ P จะชันกว่า ดังนั้นที่ระยะทาง \\(d\\) เท่ากัน กาแล็กซีในเอกภพ P จึงมีความเร็วถอยห่าง \\(v = H d\\) สูงกว่าเอกภพ Q",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 67,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "กาแล็กซี X, Y และ Z เรียงตัวเป็นเส้นตรงโดย Y อยู่ตรงกลาง ผู้สังเกตบน Y จะเห็น X และ Z เคลื่อนที่อย่างไร",
    "options": [
      "เห็น X เข้าหาและเห็น Z ถอยห่างออกไป",
      "เห็น X ถอยห่างและเห็น Z เคลื่อนที่เข้าหา",
      "เห็นทั้ง X และ Z ถอยห่างออกจาก Y ทั้งคู่",
      "เห็นทั้ง X และ Z เคลื่อนที่เข้าหา Y ทั้งคู่"
    ],
    "answer": "เห็นทั้ง X และ Z ถอยห่างออกจาก Y ทั้งคู่",
    "explanation": "การขยายตัวของอวกาศทำให้ระยะห่างระหว่างกาแล็กซีทุกคู่ที่ห่างกันมากเพิ่มขึ้น ผู้สังเกตบนกาแล็กซี Y จึงเห็นทั้ง X และ Z ถอยห่างออกจากตนเองทั้งสองฝั่ง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 68,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "เหตุใดเส้นสเปกตรัมของกาแล็กซีที่อยู่ห่างไกลจึงปรากฏการเลื่อนทางแดง (Redshift)",
    "options": [
      "ดาวฤกษ์ในกาแล็กซีนั้นมีสีแดงทุกดวง",
      "แสงถูกฝุ่นอวกาศสะท้อนจนเปลี่ยนความถี่สูงขึ้น",
      "แรงโน้มถ่วงของโลกดึงให้ความยาวคลื่นสั้นลง",
      "การขยายตัวของอวกาศยืดความยาวคลื่นให้ยาวขึ้น"
    ],
    "answer": "การขยายตัวของอวกาศยืดความยาวคลื่นให้ยาวขึ้น",
    "explanation": "การที่อวกาศขยายตัวระหว่างที่แสงเดินทางมาจากกาแล็กซีไกลทำให้ความยาวคลื่นของแสงยืดยาวขึ้น เข้าสู่ฝั่งสีแดงของสเปกตรัม เรียกว่าการเลื่อนทางแดงเชิงเอกภพวิทยา",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 69,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "ข้อใดเป็นหลักฐานสำคัญที่สนับสนุนทฤษฎีบิกแบงทั้งสองประการ",
    "options": [
      "การขยายตัวของเอกภพและรังสีไมโครเวฟพื้นหลัง",
      "การโคจรของดาวเคราะห์และการเกิดฤดูกาลบนโลก",
      "การเกิดสุริยุปราคาและการเกิดน้ำขึ้นน้ำลง",
      "การส่ายของแกนโลกและการเคลื่อนที่ของดาวเหนือ"
    ],
    "answer": "การขยายตัวของเอกภพและรังสีไมโครเวฟพื้นหลัง",
    "explanation": "หลักฐานหลักที่สนับสนุนทฤษฎีบิกแบง ได้แก่ กฎของฮับเบิล (การขยายตัวของเอกภพ), รังสีไมโครเวฟพื้นหลังของเอกภพ (CMB) และอัตราส่วนธาตุเบา (ไฮโดรเจนต่อฮีเลียม)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 70,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "หากเอกภพมีค่าคงที่ฮับเบิลสูงขึ้นกว่าเดิมโดยสมมติให้ขยายตัวสม่ำเสมอ อายุเอกภพที่ประมาณจาก \\(1/H_0\\) จะเป็นอย่างไร",
    "options": [
      "อายุเอกภพยาวนานขึ้นเพราะขยายตัวเร็วขึ้น",
      "อายุเอกภพสั้นลงเพราะขยายตัวมาถึงปัจจุบันเร็วขึ้น",
      "อายุเอกภพคงเดิมไม่ขึ้นกับค่าคงที่ฮับเบิล",
      "ไม่สามารถเปรียบเทียบได้เพราะไม่มีความสัมพันธ์"
    ],
    "answer": "อายุเอกภพสั้นลงเพราะขยายตัวมาถึงปัจจุบันเร็วขึ้น",
    "explanation": "เวลาฮับเบิล \\(t_H \\approx 1/H_0\\) แปรผกผันกับค่าคงที่ฮับเบิล หากอัตราการขยายตัว \\(H_0\\) สูงกว่า เอกภพจะใช้เวลาน้อยกว่าในการขยายตัวจากจุดเริ่มต้นมาสู่ขนาดปัจจุบัน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 71,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "ในช่วงเวลาใดที่โปรตอนและนิวตรอนรวมตัวกันเกิดนิวเคลียสฮีเลียมเป็นส่วนใหญ่",
    "options": [
      "ช่วงก่อนการเกิดควาร์กและอิเล็กตรอนในเอกภพ",
      "ช่วงปัจจุบันที่กาแล็กซีและดาวฤกษ์ก่อตัวแล้ว",
      "ช่วงไม่กี่นาทีแรกหลังการเกิดบิกแบง",
      "ช่วงหลายร้อยล้านปีหลังการเกิดดาวฤกษ์รุ่นแรก"
    ],
    "answer": "ช่วงไม่กี่นาทีแรกหลังการเกิดบิกแบง",
    "explanation": "กระบวนการสังเคราะห์นิวเคลียสบิกแบง (Big Bang Nucleosynthesis) เกิดขึ้นในช่วงประมาณ 3 นาทีแรกหลังบิกแบง เมื่ออุณหภูมิลดลงพอที่โปรตอนและนิวตรอนจะยึดเกาะเป็นนิวเคลียสฮีเลียมได้",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 72,
    "type": "question",
    "remedialTopic": "กฎของฮับเบิลและเอกภพวิทยา",
    "question": "เหตุใดกาแล็กซีแอนดรอเมดาที่อยู่ใกล้ทางช้างเผือกจึงแสดงการเลื่อนทางน้ำเงิน (Blueshift) ได้",
    "options": [
      "เพราะอวกาศระหว่างกาแล็กซีใกล้กำลังหดตัวลง",
      "เพราะดาวในแอนดรอเมดามีสีน้ำเงินเพียงสีเดียว",
      "เพราะกฎของฮับเบิลใช้ได้เฉพาะในระบบสุริยะเท่านั้น",
      "เพราะแรงโน้มถ่วงดึงให้เคลื่อนเข้าหากันชนะการขยายตัว"
    ],
    "answer": "เพราะแรงโน้มถ่วงดึงให้เคลื่อนเข้าหากันชนะการขยายตัว",
    "explanation": "ในสเกลใกล้เคียงภายในกลุ่มท้องถิ่น (Local Group) แรงโน้มถ่วงระหว่างทางช้างเผือกกับแอนดรอเมดามีอิทธิพลมากกว่าการขยายตัวของอวกาศ จึงเคลื่อนเข้าหากันและเกิด Blueshift",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // ตอนที่ 2 (ข้อกา ทฤษฎี): กลุ่มที่ 2 การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์ (ข้อ 73 - 84)
  // =========================================================================
  {
    "number": 73,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "จากกราฟการแผ่รังสีวัตถุดำดังรูป ข้อใดสรุปอุณหภูมิพื้นผิวและสีของดาว A และ C ได้ถูกต้อง<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_blackbody.png' alt='กราฟการแผ่รังสีวัตถุดำของดาว A B และ C' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "options": [
      "ดาว A ร้อนกว่าและค่อนไปทางสีน้ำเงินมากกว่า C",
      "ดาว C ร้อนกว่าและค่อนไปทางสีน้ำเงินมากกว่า A",
      "ดาว A เย็นกว่าและค่อนไปทางสีแดงมากกว่า C",
      "ดาว A และ C มีอุณหภูมิเท่ากันแต่ต่างกันที่รัศมี"
    ],
    "answer": "ดาว A ร้อนกว่าและค่อนไปทางสีน้ำเงินมากกว่า C",
    "explanation": "จากกฎของวีน \\(\\lambda_{\\max} \\propto 1/T\\) ดาว A มียอดคลื่นสั้นกว่า (\\(290\\text{ nm}\\)) จึงมีอุณหภูมิพื้นผิวสูงกว่าและมีสีค่อนไปทางสีน้ำเงิน ส่วนดาว C (\\(1{,}160\\text{ nm}\\)) เย็นกว่าและสีค่อนไปทางแดง" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 74,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ข้อใดเรียงลำดับชนิดสเปกตรัมของดาวฤกษ์จากอุณหภูมิพื้นผิวสูงไปต่ำได้ถูกต้อง",
    "options": [
      "M, K, G, F, A, B, O",
      "O, B, A, F, G, K, M",
      "O, A, B, F, G, M, K",
      "B, O, A, G, F, K, M"
    ],
    "answer": "O, B, A, F, G, K, M",
    "explanation": "ลำดับชนิดสเปกตรัมจากร้อนที่สุด (สีน้ำเงิน) ไปเย็นที่สุด (สีแดง) คือ O → B → A → F → G → K → M โดยดวงอาทิตย์จัดอยู่ในชนิด G" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 75,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "หากอุณหภูมิพื้นผิวของดาวฤกษ์เพิ่มขึ้นจากเดิม ความยาวคลื่นที่แผ่รังสีเข้มที่สุด (\\(\\lambda_{\\max}\\)) จะเปลี่ยนอย่างไร",
    "options": [
      "เพิ่มขึ้นตามอุณหภูมิแบบแปรผันตรง",
      "คงเดิมเสมอเพราะขึ้นกับรัศมีของดาวเท่านั้น",
      "ลดลงแบบแปรผกผันกับอุณหภูมิพื้นผิว",
      "เพิ่มขึ้นเป็นกำลังสี่ของอุณหภูมิพื้นผิว"
    ],
    "answer": "ลดลงแบบแปรผกผันกับอุณหภูมิพื้นผิว",
    "explanation": "ตามกฎการกระจัดของวีน \\(\\lambda_{\\max} \\cdot T = b\\) เมื่ออุณหภูมิพื้นผิว \\(T\\) สูงขึ้น ความยาวคลื่นที่แผ่รังสีสูงสุด \\(\\lambda_{\\max}\\) จะเลื่อนไปทางความยาวคลื่นที่สั้นลง" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 76,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์สีใดต่อไปนี้มีอุณหภูมิพื้นผิวสูงที่สุดและต่ำที่สุดตามลำดับ",
    "options": [
      "สีแดง และ สีน้ำเงินขาว",
      "สีเหลือง และ สีน้ำเงินขาว",
      "สีส้ม และ สีขาวเหลือง",
      "สีน้ำเงินขาว และ สีแดง"
    ],
    "answer": "สีน้ำเงินขาว และ สีแดง",
    "explanation": "ดาวสีน้ำเงินขาวแผ่รังสีสูงสุดที่ความยาวคลื่นสั้นจึงมีอุณหภูมิพื้นผิวสูงที่สุด ส่วนดาวสีแดงแผ่รังสีสูงสุดที่ความยาวคลื่นยาวจึงมีอุณหภูมิพื้นผิวต่ำที่สุด",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 77,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "จากกฎสเตฟาน–โบลต์ซมันน์ (\\(F = \\sigma T^4\\)) ฟลักซ์พลังงานต่อหน่วยพื้นที่ผิวของดาวขึ้นอยู่กับปริมาณใดโดยตรง",
    "options": [
      "ขึ้นอยู่กับอุณหภูมิพื้นผิวเพียงอย่างเดียว",
      "ขึ้นอยู่กับระยะทางจากโลกถึงดาวดวงนั้น",
      "ขึ้นอยู่กับรัศมีของดาวเพียงอย่างเดียว",
      "ขึ้นอยู่กับมวลรวมทั้งหมดของดาวดวงนั้น"
    ],
    "answer": "ขึ้นอยู่กับอุณหภูมิพื้นผิวเพียงอย่างเดียว",
    "explanation": "ฟลักซ์พลังงานที่แผ่ออกจากพื้นผิวดาว \\(F = \\sigma T^4\\) ขึ้นกับอุณหภูมิพื้นผิวยกกำลังสี่เพียงอย่างเดียว ไม่ขึ้นกับขนาดรัศมีหรือระยะทางจากผู้สังเกต",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 78,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์สองดวงมีกำลังส่องสว่างรวม (\\(L\\)) เท่ากัน แต่ดาว A เย็นกว่าดาว B ข้อใดเปรียบเทียบรัศมีของดาวทั้งสองได้ถูกต้อง",
    "options": [
      "ดาว A มีรัศมีเล็กกว่าดาว B มาก",
      "ดาว A มีรัศมีใหญ่กว่าดาว B มาก",
      "ดาว A และดาว B มีรัศมีเท่ากันพอดี",
      "ดาว A ต้องอยู่ใกล้โลกมากกว่าดาว B"
    ],
    "answer": "ดาว A มีรัศมีใหญ่กว่าดาว B มาก",
    "explanation": "จาก \\(L = 4\\pi R^2 \\sigma T^4\\) เมื่อ \\(L\\) เท่ากัน ดาวที่มีอุณหภูมิพื้นผิวต่ำกว่าจะแผ่พลังงานต่อพื้นที่ได้น้อยกว่า จึงต้องมีพื้นที่ผิวและรัศมีใหญ่กว่าจึงจะให้กำลังส่องสว่างรวมเท่ากัน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 79,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "หากดาวฤกษ์มีอุณหภูมิพื้นผิวสูงมากแต่กำลังส่องสว่างรวม (\\(L\\)) ต่ำมาก ข้อสรุปใดถูกต้องที่สุด",
    "options": [
      "ดาวดวงนั้นมีรัศมีใหญ่มากกว่าดวงอาทิตย์",
      "ดาวดวงนั้นมีมวลน้อยมากและยังเย็นจัด",
      "ดาวดวงนั้นมีรัศมีเล็กมากเมื่อเทียบกับดวงอาทิตย์",
      "ดาวดวงนั้นอยู่ห่างจากโลกน้อยกว่าดวงอาทิตย์"
    ],
    "answer": "ดาวดวงนั้นมีรัศมีเล็กมากเมื่อเทียบกับดวงอาทิตย์",
    "explanation": "อุณหภูมิพื้นผิวสูงทำให้ฟลักซ์ \\(F = \\sigma T^4\\) สูงมาก แต่กำลังส่องสว่างรวม \\(L = 4\\pi R^2 F\\) ต่ำ แสดงว่าพื้นที่ผิวและรัศมี \\(R\\) ของดาวต้องเล็กมาก (เช่น ดาวแคระขาว)" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 80,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "จากกราฟการแผ่รังสีวัตถุดำดังรูป ดาว B มียอดกราฟอยู่ในช่วงใดของสเปกตรัมแม่เหล็กไฟฟ้า<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_blackbody.png' alt='กราฟการแผ่รังสีวัตถุดำของดาว A B และ C' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "options": [
      "ช่วงรังสีอัลตราไวโอเลต",
      "ช่วงรังสีอินฟราเรด",
      "ช่วงคลื่นวิทยุพลังงานต่ำ",
      "ช่วงแสงที่ตามองเห็นได้"
    ],
    "answer": "ช่วงแสงที่ตามองเห็นได้",
    "explanation": "ยอดกราฟของดาว B อยู่ที่ \\(\\lambda_{\\max} = 580\\text{ nm}\\) ซึ่งตกอยู่ในแถบแสงที่ตามองเห็น (380–750 nm) คล้ายแสงสีเหลือง–เขียว",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 81,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "หากดาวฤกษ์มีอุณหภูมิพื้นผิวคงเดิมแต่ขยายตัวจนรัศมีใหญ่ขึ้น กำลังส่องสว่างรวมและฟลักซ์ผิวเปลี่ยนอย่างไร",
    "options": [
      "กำลังส่องสว่างเพิ่มและฟลักซ์ผิวคงเดิม",
      "กำลังส่องสว่างลดและฟลักซ์ผิวเพิ่มขึ้น",
      "กำลังส่องสว่างคงเดิมและฟลักซ์ผิวลดลง",
      "กำลังส่องสว่างเพิ่มและฟลักซ์ผิวเพิ่มขึ้น"
    ],
    "answer": "กำลังส่องสว่างเพิ่มและฟลักซ์ผิวคงเดิม",
    "explanation": "ฟลักซ์พลังงานต่อหน่วยพื้นที่ \\(F = \\sigma T^4\\) คงเดิมเพราะ \\(T\\) ไม่เปลี่ยน แต่พื้นที่ผิว \\(4\\pi R^2\\) เพิ่มขึ้น กำลังส่องสว่างรวม \\(L = 4\\pi R^2 F\\) จึงเพิ่มขึ้น",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 82,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ข้อใดอธิบายความแตกต่างระหว่างความเข้มสูงสุดในกราฟวัตถุดำของดาวร้อนกับดาวเย็นได้ถูกต้อง",
    "options": [
      "ดาวร้อนมีกราฟต่ำกว่าและยอดเลื่อนไปทางขวา",
      "ดาวร้อนมีกราฟสูงกว่าและยอดเลื่อนไปทางซ้าย",
      "ดาวร้อนมีกราฟสูงกว่าและยอดเลื่อนไปทางขวา",
      "ดาวร้อนมีกราฟต่ำกว่าและยอดเลื่อนไปทางซ้าย"
    ],
    "answer": "ดาวร้อนมีกราฟสูงกว่าและยอดเลื่อนไปทางซ้าย",
    "explanation": "ดาวที่ร้อนกว่าแผ่พลังงานต่อหน่วยพื้นที่ได้สูงกว่าทุกความยาวคลื่น (กราฟสูงกว่า) และความยาวคลื่นสูงสุด \\(\\lambda_{\\max}\\) สั้นกว่า (ยอดเลื่อนไปทางซ้าย)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 83,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "เหตุใดดวงอาทิตย์ซึ่งแผ่รังสีสูงสุดในย่านแสงสีเขียว–เหลืองจึงปรากฏให้ตาคนเห็นเป็นสีขาวอมเหลือง",
    "options": [
      "เพราะดวงอาทิตย์ไม่แผ่รังสีสีแดงและสีน้ำเงิน",
      "เพราะบรรยากาศโลกกรองแสงสีเขียวออกหมด",
      "เพราะดวงอาทิตย์แผ่ผสมทุกสีในช่วงที่ตามองเห็น",
      "เพราะตาคนไม่สามารถมองเห็นความยาวคลื่น 500 nm"
    ],
    "answer": "เพราะดวงอาทิตย์แผ่ผสมทุกสีในช่วงที่ตามองเห็น",
    "explanation": "กราฟการแผ่รังสีวัตถุดำของดวงอาทิตย์ครอบคลุมทุกสีในสเปกตรัมแสงที่ตามองเห็น เมื่อแสงสีแดง เหลือง เขียว และน้ำเงินผสมกันจึงปรากฏเป็นสีขาวอมเหลือง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 84,
    "type": "question",
    "remedialTopic": "การแผ่รังสีวัตถุดำและกฎสเตฟาน–โบลต์ซมันน์",
    "question": "ดาวฤกษ์สองดวงมีรัศมีเท่ากันทุกประการ แต่ดาว X มีอุณหภูมิพื้นผิวสูงกว่าดาว Y ข้อใดสรุปได้ถูกต้อง",
    "options": [
      "ดาว X มีกำลังส่องสว่างต่ำกว่าและสีแดงกว่า",
      "ดาว X มีกำลังส่องสว่างเท่ากันและสีน้ำเงินกว่า",
      "ดาว X มีกำลังส่องสว่างสูงกว่าและสีแดงกว่า",
      "ดาว X มีกำลังส่องสว่างสูงกว่าและสีน้ำเงินกว่า"
    ],
    "answer": "ดาว X มีกำลังส่องสว่างสูงกว่าและสีน้ำเงินกว่า",
    "explanation": "เมื่อ \\(R\\) เท่ากัน ดาวที่ร้อนกว่าจะมี \\(L = 4\\pi R^2 \\sigma T^4\\) สูงกว่า และมี \\(\\lambda_{\\max}\\) สั้นกว่าจึงมีสีค่อนไปทางสีน้ำเงินมากกว่า",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // ตอนที่ 2 (ข้อกา ทฤษฎี): กลุ่มที่ 3 มุมพารัลแลกซ์และกฎกำลังสองผกผัน (ข้อ 85 - 96)
  // =========================================================================
  {
    "number": 85,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "การวัดระยะทางดาวฤกษ์ด้วยวิธีพารัลแลกซ์ตรีโกณมิติจากโลกอาศัยปรากฏการณ์ใดเป็นหลัก",
    "options": [
      "ตำแหน่งปรากฏของดาวเทียบดาวพื้นหลังเมื่อโลกโคจร",
      "การเปลี่ยนสีของดาวเมื่อโลกหมุนรอบตัวเองครบวัน",
      "การเปลี่ยนแปลงขนาดเชิงมุมของดวงจันทร์ตลอดเดือน",
      "การเลื่อนทางแดงของสเปกตรัมดาวฤกษ์ทุกดวงในฟ้า"
    ],
    "answer": "ตำแหน่งปรากฏของดาวเทียบดาวพื้นหลังเมื่อโลกโคจร",
    "explanation": "เมื่อโลกโคจรรอบดวงอาทิตย์ห่างกัน 6 เดือน (เส้นฐาน 2 AU) ดาวที่อยู่ใกล้จะเปลี่ยนตำแหน่งปรากฏเล็กน้อยเมื่อเทียบกับดาวพื้นหลังที่อยู่ไกลมาก ทำให้คำนวณระยะทางได้" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 86,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ข้อใดอธิบายความสัมพันธ์ระหว่างมุมพารัลแลกซ์ (\\(p''\\)) กับระยะทางของดาวฤกษ์ (\\(d_{\\text{pc}}\\)) ได้ถูกต้อง",
    "options": [
      "ดาวที่อยู่ไกลมากขึ้นจะมีมุมพารัลแลกซ์ใหญ่ขึ้น",
      "ดาวที่อยู่ไกลมากขึ้นจะมีมุมพารัลแลกซ์เล็กลง",
      "มุมพารัลแลกซ์คงเดิมไม่ขึ้นกับระยะทางของดาว",
      "มุมพารัลแลกซ์แปรผันตรงกับกำลังสองของระยะทาง"
    ],
    "answer": "ดาวที่อยู่ไกลมากขึ้นจะมีมุมพารัลแลกซ์เล็กลง",
    "explanation": "จาก \\(d_{\\text{pc}} = 1/p''\\) มุมพารัลแลกซ์แปรผกผันกับระยะทาง ดังนั้นดาวที่อยู่ไกลออกไปจึงมีมุมพารัลแลกซ์เล็กลงเรื่อย ๆ",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 87,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "นิยามของระยะทาง 1 พาร์เซก (parsec) ตรงกับข้อใดมากที่สุด",
    "options": [
      "ระยะทางที่แสงเดินทางในสุญญากาศครบหนึ่งปี",
      "ระยะทางเฉลี่ยระหว่างโลกกับดวงอาทิตย์พอดี",
      "ระยะทางที่ดาวมีมุมพารัลแลกซ์เท่ากับหนึ่งพิลิปดา",
      "ระยะทางที่ดาวมีมุมพารัลแลกซ์เท่ากับหนึ่งองศา"
    ],
    "answer": "ระยะทางที่ดาวมีมุมพารัลแลกซ์เท่ากับหนึ่งพิลิปดา",
    "explanation": "1 พาร์เซก (parallax of one arcsecond) คือระยะทางที่เส้นฐาน 1 AU รองรับมุม 1 พิลิปดา (\\(1''\\)) มีค่าประมาณ \\(3.26\\) ปีแสง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 88,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "เหตุใดกล้องโทรทรรศน์อวกาศจึงวัดมุมพารัลแลกซ์ของดาวได้ละเอียดกว่ากล้องบนพื้นโลก",
    "options": [
      "เพราะกล้องอวกาศอยู่ห่างจากดวงอาทิตย์มากกว่ามาก",
      "เพราะดาวในอวกาศสว่างกว่าดาวจริงเป็นร้อยเท่า",
      "เพราะกล้องอวกาศไม่ต้องโคจรรอบดวงอาทิตย์อีก",
      "เพราะไม่มีการรบกวนจากบรรยากาศโลกที่ทำให้ภาพพร่า"
    ],
    "answer": "เพราะไม่มีการรบกวนจากบรรยากาศโลกที่ทำให้ภาพพร่า",
    "explanation": "ชั้นบรรยากาศโลกทำให้แสงดาวสั่นไหวและกระเจิง (atmospheric seeing) การส่งกล้องโทรทรรศน์ขึ้นสู่อวกาศช่วยขจัดความคลาดเคลื่อนนี้ จึงวัดมุมเล็ก ๆ ได้แม่นยำกว่ามาก",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 89,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "หากส่งกล้องโทรทรรศน์ไปโคจรรอบดาวอังคารแทนโลก จะส่งผลต่อการวัดพารัลแลกซ์อย่างไร",
    "options": [
      "มุมพารัลแลกซ์ใหญ่ขึ้นจึงวัดระยะได้ไกลขึ้น",
      "มุมพารัลแลกซ์เล็กลงจึงวัดระยะได้ใกล้ลง",
      "มุมพารัลแลกซ์เท่าเดิมเพราะดาวอยู่ไกลเท่าเดิม",
      "ไม่สามารถใช้วิธีพารัลแลกซ์วัดดาวได้อีกต่อไป"
    ],
    "answer": "มุมพารัลแลกซ์ใหญ่ขึ้นจึงวัดระยะได้ไกลขึ้น",
    "explanation": "วงโคจรดาวอังคารมีรัศมีประมาณ 1.52 AU (เส้นฐานกว้างกว่าโลก) จึงทำให้มุมพารัลแลกซ์ของดาวดวงเดิมใหญ่ขึ้นราว 1.52 เท่า และวัดดาวที่ไกลขึ้นได้",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 90,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "เหตุใดจึงไม่สามารถใช้วิธีพารัลแลกซ์ตรีโกณมิติวัดระยะทางของกาแล็กซีที่อยู่ไกลหลายล้านปีแสงได้",
    "options": [
      "เพราะกาแล็กซีไม่แผ่แสงในช่วงที่ตามองเห็นได้",
      "เพราะมุมพารัลแลกซ์เล็กเกินกว่าจะตรวจวัดได้",
      "เพราะกาแล็กซีเคลื่อนที่เร็วกว่าแสงทุกแห่ง",
      "เพราะวิธีนี้ใช้ได้เฉพาะกับวัตถุในระบบสุริยะ"
    ],
    "answer": "เพราะมุมพารัลแลกซ์เล็กเกินกว่าจะตรวจวัดได้",
    "explanation": "ระยะทางระดับหลายล้านปีแสงทำให้มุมพารัลแลกซ์เล็กกว่าระดับไมโครพิลิปดา ซึ่งเล็กเกินขีดจำกัดความละเอียดของกล้องในปัจจุบัน จึงต้องใช้วิธีเทียนมาตรฐานแทน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 91,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ตามกฎกำลังสองผกผัน (\\(B = L / 4\\pi d^2\\)) หากระยะทางระหว่างผู้สังเกตกับดาวเพิ่มขึ้น ความสว่างปรากฏเปลี่ยนอย่างไร",
    "options": [
      "ความสว่างปรากฏลดลงเร็วมากตามกำลังสองระยะทาง",
      "ความสว่างปรากฏเพิ่มขึ้นตามกำลังสองของระยะทาง",
      "ความสว่างปรากฏลดลงช้ากว่าการแปรผกผันเชิงเส้น",
      "ความสว่างปรากฏคงเดิมเพราะกำลังส่องสว่างคงที่"
    ],
    "answer": "ความสว่างปรากฏลดลงเร็วมากตามกำลังสองระยะทาง",
    "explanation": "พลังงานแสงกระจายออกเป็นทรงกลมที่มีพื้นที่ผิว \\(4\\pi d^2\\) เมื่อระยะทางเพิ่มขึ้น ความสว่างปรากฏ \\(B\\) จึงลดลงแปรผกผันกับ \\(d^2\\)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 92,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาวสองดวงปรากฏสว่างเท่ากันบนท้องฟ้าโลก แต่ดาว A อยู่ไกลกว่าดาว B มาก ข้อสรุปใดถูกต้อง",
    "options": [
      "ดาว A มีกำลังส่องสว่างจริงน้อยกว่าดาว B",
      "ดาว A และดาว B มีกำลังส่องสว่างจริงเท่ากัน",
      "ดาว A มีอุณหภูมิพื้นผิวต่ำกว่าดาว B เสมอ",
      "ดาว A มีกำลังส่องสว่างจริงมากกว่าดาว B"
    ],
    "answer": "ดาว A มีกำลังส่องสว่างจริงมากกว่าดาว B",
    "explanation": "เมื่อความสว่างปรากฏ \\(B\\) เท่ากัน ดาวที่อยู่ไกลกว่าจะต้องมีกำลังส่องสว่างจริง \\(L = 4\\pi d^2 B\\) มากกว่ามากเพื่อชดเชยการจางลงตามระยะทาง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 93,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ดาว X มีมุมพารัลแลกซ์ใหญ่กว่าดาว Y เมื่อสังเกตจากวงโคจรโลก ดาวใดอยู่ใกล้โลกมากกว่า",
    "options": [
      "ดาว X อยู่ใกล้โลกมากกว่าดาว Y",
      "ดาว Y อยู่ใกล้โลกมากกว่าดาว X",
      "ทั้งสองอยู่ห่างเท่ากันแต่ขนาดต่างกัน",
      "ไม่สามารถระบุได้เพราะไม่ทราบสีของดาว"
    ],
    "answer": "ดาว X อยู่ใกล้โลกมากกว่าดาว Y",
    "explanation": "จาก \\(d_{\\text{pc}} = 1/p''\\) ดาวที่มีมุมพารัลแลกซ์ใหญ่กว่าจะอยู่ใกล้โลกมากกว่าดาวที่มีมุมพารัลแลกซ์เล็กกว่า",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 94,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "ความแตกต่างหลักระหว่างกำลังส่องสว่างจริง (\\(L\\)) และความสว่างปรากฏ (\\(B\\)) คือข้อใด",
    "options": [
      "กำลังส่องสว่างขึ้นกับระยะทางส่วนความสว่างคงที่",
      "กำลังส่องสว่างเป็นสมบัติจริงส่วนความสว่างขึ้นกับระยะ",
      "ทั้งสองค่าขึ้นกับระยะทางจากโลกถึงดาวดวงนั้น",
      "ทั้งสองค่าเป็นสมบัติจริงที่ไม่ขึ้นกับระยะทาง"
    ],
    "answer": "กำลังส่องสว่างเป็นสมบัติจริงส่วนความสว่างขึ้นกับระยะ",
    "explanation": "กำลังส่องสว่าง (Luminosity, \\(L\\)) คือพลังงานรวมที่ดาวแผ่จริงต่อวินาที (ไม่ขึ้นกับผู้สังเกต) ส่วนความสว่างปรากฏ (Apparent Brightness, \\(B\\)) คือฟลักซ์ที่ผู้สังเกตได้รับ ซึ่งลดลงตาม \\(1/d^2\\)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 95,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "หากดาว A และ B มีกำลังส่องสว่างจริงเท่ากันทุกประการ แต่ดาว A ปรากฏสว่างกว่าดาว B ข้อใดถูกต้อง",
    "options": [
      "ดาว A ต้องมีอุณหภูมิผิวสูงกว่าดาว B",
      "ดาว A ต้องมีรัศมีใหญ่กว่าดาว B",
      "ดาว A อยู่ใกล้โลกมากกว่าดาว B",
      "ดาว B อยู่ใกล้โลกมากกว่าดาว A"
    ],
    "answer": "ดาว A อยู่ใกล้โลกมากกว่าดาว B",
    "explanation": "เมื่อ \\(L_A = L_B\\) จากกฎกำลังสองผกผัน \\(B \\propto 1/d^2\\) ดาวที่ปรากฏสว่างกว่าต้องอยู่ใกล้โลกมากกว่า",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 96,
    "type": "question",
    "remedialTopic": "มุมพารัลแลกซ์และกฎกำลังสองผกผันของความสว่าง",
    "question": "กล้องโทรทรรศน์สองตัวสังเกตจากวงโคจรโลกเหมือนกัน กล้องที่ 1 วัดมุมได้ละเอียดกว่ากล้องที่ 2 ผลจะเป็นอย่างไร",
    "options": [
      "กล้องที่ 1 วัดดาวได้ใกล้กว่าเท่านั้น",
      "กล้องที่ 1 วัดความสว่างได้ต่ำลงเสมอ",
      "กล้องทั้งสองวัดระยะทางได้เท่ากันพอดี",
      "กล้องที่ 1 วัดระยะทางดาวได้ไกลกว่า"
    ],
    "answer": "กล้องที่ 1 วัดระยะทางดาวได้ไกลกว่า",
    "explanation": "กล้องที่วัดมุมละเอียดกว่าสามารถตรวจจับมุมพารัลแลกซ์ \\(p''\\) ที่มีค่าน้อยกว่าได้ จึงคำนวณระยะทาง \\(d = 1/p''\\) ไปได้ไกลกว่า",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // ตอนที่ 2 (ข้อกา ทฤษฎี): กลุ่มที่ 4 โชติมาตรและโมดูลัสระยะทาง (ข้อ 97 - 108)
  // =========================================================================
  {
    "number": 97,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "โชติมาตรสัมบูรณ์ (\\(M\\)) หมายถึงความสว่างปรากฏของดาวฤกษ์เมื่อสมมติให้ดาวนั้นอยู่ที่ระยะห่างมาตรฐานเท่าใด",
    "options": [
      "ระยะห่าง 10 พาร์เซกจากผู้สังเกต",
      "ระยะห่าง 1 พาร์เซกจากผู้สังเกต",
      "ระยะห่าง 10 ปีแสงจากผู้สังเกต",
      "ระยะห่าง 1 หน่วยดาราศาสตร์จากโลก"
    ],
    "answer": "ระยะห่าง 10 พาร์เซกจากผู้สังเกต",
    "explanation": "โชติมาตรสัมบูรณ์ถูกนิยามให้เป็นค่าโชติมาตรปรากฏที่ผู้สังเกตจะวัดได้หากนำดาวดวงนั้นมาวางที่ระยะมาตรฐาน \\(10\\text{ pc}\\) เพื่อเปรียบเทียบกำลังส่องสว่างจริงของดาวอย่างยุติธรรม" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 98,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ A มีโชติมาตรปรากฏ \\(m_A = -1.5\\) และดาว B มี \\(m_B = +2.5\\) ข้อใดเปรียบเทียบความสว่างปรากฏได้ถูกต้อง",
    "options": [
      "ดาว B สว่างปรากฏมากกว่าดาว A",
      "ดาว A สว่างปรากฏมากกว่าดาว B",
      "ดาวทั้งสองสว่างปรากฏเท่ากันพอดี",
      "ดาว A มองไม่เห็นด้วยตาเปล่าบนโลก"
    ],
    "answer": "ดาว A สว่างปรากฏมากกว่าดาว B",
    "explanation": "ในมาตรวัดโชติมาตร ยิ่งตัวเลขน้อยหรือติดลบมาก ดาวยิ่งสว่างมาก ดังนั้นดาว A (\\(-1.5\\)) จึงสว่างปรากฏมากกว่าดาว B (\\(+2.5\\))" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 99,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "หากดาวฤกษ์ดวงหนึ่งอยู่ห่างจากโลกน้อยกว่า \\(10\\text{ pc}\\) ความสัมพันธ์ระหว่าง \\(m\\) กับ \\(M\\) จะเป็นอย่างไร",
    "options": [
      "โชติมาตรปรากฏเท่ากับโชติมาตรสัมบูรณ์ (\\(m = M\\))",
      "โชติมาตรปรากฏมากกว่าโชติมาตรสัมบูรณ์ (\\(m > M\\))",
      "โชติมาตรสัมบูรณ์มากกว่าโชติมาตรปรากฏ (\\(M > m\\))",
      "ไม่สามารถเปรียบเทียบได้ถ้าไม่ทราบสีของดาว"
    ],
    "answer": "โชติมาตรสัมบูรณ์มากกว่าโชติมาตรปรากฏ (\\(M > m\\))",
    "explanation": "เมื่อดาวอยู่ใกล้กว่า \\(10\\text{ pc}\\) ดาวจะปรากฏสว่างกว่าตอนอยู่ที่ \\(10\\text{ pc}\\) ทำให้ค่า \\(m < M\\) หรือ \\(M > m\\) (เช่น ดวงอาทิตย์มี \\(m = -26.7, M = +4.8\\))",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 100,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "หากดาวฤกษ์ดวงหนึ่งอยู่ห่างจากโลกมากกว่า \\(10\\text{ pc}\\) ความสัมพันธ์ระหว่าง \\(m\\) กับ \\(M\\) จะเป็นอย่างไร",
    "options": [
      "โชติมาตรปรากฏเท่ากับโชติมาตรสัมบูรณ์ (\\(m = M\\))",
      "โชติมาตรสัมบูรณ์มากกว่าโชติมาตรปรากฏ (\\(M > m\\))",
      "โชติมาตรปรากฏเป็นลบเสมอไม่ว่าสว่างเท่าใด",
      "โชติมาตรปรากฏมากกว่าโชติมาตรสัมบูรณ์ (\\(m > M\\))"
    ],
    "answer": "โชติมาตรปรากฏมากกว่าโชติมาตรสัมบูรณ์ (\\(m > M\\))",
    "explanation": "เมื่อดาวอยู่ไกลกว่า \\(10\\text{ pc}\\) แสงจะจางกว่าตอนอยู่ที่ \\(10\\text{ pc}\\) ทำให้ค่าโชติมาตรปรากฏสูงกว่าโชติมาตรสัมบูรณ์ (\\(m - M > 0\\))",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 101,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ปริมาณ \\((m - M)\\) หรือโมดูลัสระยะทาง (Distance Modulus) สามารถนำไปใช้หาสมบัติใดของดาวฤกษ์ได้โดยตรง",
    "options": [
      "ระยะทางจากโลกถึงดาวฤกษ์ดวงนั้น",
      "อุณหภูมิพื้นผิวของดาวฤกษ์ดวงนั้น",
      "องค์ประกอบธาตุเคมีในแกนกลางของดาว",
      "อายุขัยบนแถบลำดับหลักของดาวฤกษ์"
    ],
    "answer": "ระยะทางจากโลกถึงดาวฤกษ์ดวงนั้น",
    "explanation": "จากสมการ \\(d_{\\text{pc}} = 10^{(m - M + 5)/5}\\) ค่าโมดูลัสระยะทาง \\(m - M\\) ใช้คำนวณระยะทางของดาวฤกษ์ได้โดยตรง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 102,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ที่มีค่าโชติมาตรสัมบูรณ์ \\(M = -6.0\\) และอุณหภูมิพื้นผิว \\(3{,}600\\text{ K}\\) น่าจะเป็นดาวประเภทใด",
    "options": [
      "ดาวแคระขาวร้อนจัดที่อยู่ใกล้โลก",
      "ดาวยักษ์แดงหรือดาวยักษ์ใหญ่แดง",
      "ดาวแคระแดงขนาดเล็กบนแถบลำดับหลัก",
      "ดาวยักษ์น้ำเงินชนิดสเปกตรัม O"
    ],
    "answer": "ดาวยักษ์แดงหรือดาวยักษ์ใหญ่แดง",
    "explanation": "ค่า \\(M = -6.0\\) แสดงว่ากำลังส่องสว่างจริงสูงมาก แต่อุณหภูมิพื้นผิวต่ำ (\\(3{,}600\\text{ K}\\) สีแดง) จึงต้องมีรัศมีใหญ่มาก จัดเป็นดาวยักษ์แดงหรือดาวยักษ์ใหญ่แดง",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 103,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ที่มีค่าโชติมาตรสัมบูรณ์ \\(M = +12.0\\) และอุณหภูมิพื้นผิว \\(18{,}000\\text{ K}\\) น่าจะเป็นดาวประเภทใด",
    "options": [
      "ดาวยักษ์น้ำเงินที่มีมวลสูงมาก",
      "ดาวยักษ์แดงที่มีรัศมีขนาดมหึมา",
      "ดาวแคระขาวที่มีขนาดเล็กและร้อน",
      "ดาวฤกษ์สีเหลืองคล้ายดวงอาทิตย์"
    ],
    "answer": "ดาวแคระขาวที่มีขนาดเล็กและร้อน",
    "explanation": "ค่า \\(M = +12.0\\) แสดงว่ากำลังส่องสว่างจริงต่ำมาก แต่อุณหภูมิพื้นผิวสูง (\\(18{,}000\\text{ K}\\)) แสดงว่ารัศมีเล็กมาก จึงเป็นดาวแคระขาว" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 104,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "หากดาวฤกษ์สองดวงมีโชติมาตรสัมบูรณ์เท่ากัน (\\(M_A = M_B\\)) ข้อใดถูกต้องเสมอ",
    "options": [
      "ดาวทั้งสองดวงอยู่ห่างจากโลกเท่ากัน",
      "ดาวทั้งสองดวงมีรัศมีเท่ากันทุกประการ",
      "ดาวทั้งสองดวงมีอุณหภูมิพื้นผิวเท่ากัน",
      "ดาวทั้งสองดวงมีกำลังส่องสว่างจริงเท่ากัน"
    ],
    "answer": "ดาวทั้งสองดวงมีกำลังส่องสว่างจริงเท่ากัน",
    "explanation": "โชติมาตรสัมบูรณ์ขึ้นอยู่กับกำลังส่องสว่างจริง \\(L\\) เพียงอย่างเดียว เมื่อ \\(M_A = M_B\\) จึงสรุปได้แน่นอนว่า \\(L_A = L_B\\) แม้รัศมีและอุณหภูมิอาจต่างกันได้",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 105,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวใดต่อไปนี้มีค่าโชติมาตรปรากฏเท่ากับโชติมาตรสัมบูรณ์ (\\(m = M\\)) พอดี",
    "options": [
      "ดาวที่อยู่ห่างจากโลก 10 พาร์เซก",
      "ดาวที่อยู่ห่างจากโลก 1 พาร์เซก",
      "ดาวที่อยู่ห่างจากโลก 100 พาร์เซก",
      "ดาวที่อยู่ห่างจากโลก 10 ปีแสง"
    ],
    "answer": "ดาวที่อยู่ห่างจากโลก 10 พาร์เซก",
    "explanation": "จาก \\(m - M = 5\\log_{10}(d_{\\text{pc}}) - 5\\) เมื่อ \\(d = 10\\text{ pc}\\) จะได้ \\(\\log_{10}(10) = 1\\) ทำให้ \\(m - M = 0\\) หรือ \\(m = M\\)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 106,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "การสังเกตการณ์ดาวฤกษ์ที่สว่างจ้ามากบนท้องฟ้าด้วยตาเปล่าไม่สามารถสรุปเรื่องใดได้ทันที",
    "options": [
      "โชติมาตรปรากฏมีค่าค่อนข้างน้อย",
      "ดาวนั้นมีกำลังส่องสว่างจริงสูงสุดเสมอ",
      "ฟลักซ์แสงที่มาถึงตาโลกค่อนข้างสูง",
      "สามารถมองเห็นได้ง่ายกว่าดาวโชติมาตร +6"
    ],
    "answer": "ดาวนั้นมีกำลังส่องสว่างจริงสูงสุดเสมอ",
    "explanation": "ดาวที่ดูสว่างบนฟ้าอาจอยู่ใกล้โลกมากก็ได้ (เช่น Alpha Centauri) จึงไม่สามารถสรุปได้ว่ามีกำลังส่องสว่างจริงสูงกว่าดาวที่ดูจางแต่อยู่ไกลมาก",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 107,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ดาวฤกษ์ที่จางที่สุดซึ่งคนสายตาปกติพอจะมองเห็นได้ด้วยตาเปล่าในคืนเดือนมืดมีโชติมาตรปรากฏประมาณเท่าใด",
    "options": [
      "ประมาณ 0 ถึง +1",
      "ประมาณ +2 ถึง +3",
      "ประมาณ +6 ถึง +6.5",
      "ประมาณ +12 ถึง +15"
    ],
    "answer": "ประมาณ +6 ถึง +6.5",
    "explanation": "ขีดจำกัดการมองเห็นด้วยตาเปล่าของมนุษย์ภายใต้ท้องฟ้ามืดสนิทอยู่ที่ประมาณโชติมาตรปรากฏ \\(+6\\) (ดาวที่มีค่ามากกว่านั้นเช่น +8 ต้องใช้กล้องช่วยดู)",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 108,
    "type": "question",
    "remedialTopic": "โชติมาตรและโมดูลัสระยะทาง",
    "question": "ค่าผลต่างโชติมาตรที่เพิ่มขึ้นทีละ 5 หน่วย (เช่นจาก +1 เป็น +6) หมายถึงความสว่างเปลี่ยนไปอย่างไร",
    "options": [
      "ความสว่างเพิ่มขึ้นเป็น 5 เท่าของเดิม",
      "ความสว่างลดลงเหลือ 1/5 ของเดิม",
      "ความสว่างเพิ่มขึ้นเป็น 100 เท่าของเดิม",
      "ความสว่างลดลงเหลือ 1/100 ของเดิม"
    ],
    "answer": "ความสว่างลดลงเหลือ 1/100 ของเดิม",
    "explanation": "ตามสเกลพ็อกสัน ค่าโชติมาตรที่สูงขึ้น \\(5\\) หน่วยหมายถึงความสว่างลดลง \\(2.512^5 \\approx 100\\) เท่า หรือเหลือ \\(1/100\\) ของเดิม",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },

  // =========================================================================
  // ตอนที่ 2 (ข้อกา ทฤษฎี): กลุ่มที่ 5 แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ (ข้อ 109 - 120)
  // =========================================================================
  {
    "number": 109,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "บนแผนภาพ H–R ดังรูป ดาวดวงใดมีรัศมีใหญ่ที่สุดและเล็กที่สุดตามลำดับ<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "options": [
      "ดาว Y และ ดาว Z",
      "ดาว W และ ดาว X",
      "ดาว Z และ ดาว Y",
      "ดาว X และ ดาว W"
    ],
    "answer": "ดาว Y และ ดาว Z",
    "explanation": "ดาว Y อยู่มุมบนขวา (เย็นแต่สว่างมาก → รัศมีใหญ่ที่สุด ประมาณ \\(40 R_\\odot\\)) ส่วนดาว Z อยู่มุมล่างซ้าย (ร้อนแต่สว่างน้อยมาก → รัศมีเล็กที่สุด ประมาณ \\(0.025 R_\\odot\\))" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 110,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "เหตุใดดาว Z บนแผนภาพ H–R ดังรูปจึงปรากฏอยู่มุมล่างซ้ายของแผนภาพ<br><div class='flex justify-center my-4'><img src='../assets/images/junior_midterm_m2-re1_hr.png' alt='แผนภาพ H-R แสดงตำแหน่งดาว W X Y และ Z' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "options": [
      "มีอุณหภูมิพื้นผิวต่ำและมีรัศมีใหญ่มาก",
      "มีอุณหภูมิพื้นผิวสูงมากและรัศมีเล็กมาก",
      "มีอุณหภูมิพื้นผิวสูงมากและรัศมีใหญ่มาก",
      "มีอุณหภูมิพื้นผิวต่ำและมีรัศมีเล็กมาก"
    ],
    "answer": "มีอุณหภูมิพื้นผิวสูงมากและรัศมีเล็กมาก",
    "explanation": "แกนนอนของแผนภาพ H–R มีอุณหภูมิสูงทางด้านซ้าย ส่วนแกนตั้งด้านล่างคือกำลังส่องสว่างต่ำ ดังนั้นมุมล่างซ้ายจึงเป็นดาวที่ร้อนมากแต่ขนาดเล็กมาก (ดาวแคระขาว)" + STELLAR_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 111,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "บนแผนภาพ H–R ปกติ แกนนอนและแกนตั้งนิยมกำหนดทิศทางการเพิ่มขึ้นของปริมาณอย่างไร",
    "options": [
      "อุณหภูมิเพิ่มไปขวา กำลังส่องสว่างเพิ่มขึ้นบน",
      "อุณหภูมิเพิ่มไปซ้าย กำลังส่องสว่างเพิ่มลงล่าง",
      "อุณหภูมิเพิ่มไปซ้าย กำลังส่องสว่างเพิ่มขึ้นบน",
      "อุณหภูมิเพิ่มไปขวา กำลังส่องสว่างเพิ่มลงล่าง"
    ],
    "answer": "อุณหภูมิเพิ่มไปซ้าย กำลังส่องสว่างเพิ่มขึ้นบน",
    "explanation": "แผนภาพ H–R มาตรฐานมีอุณหภูมิพื้นผิวเพิ่มขึ้นจากขวาไปซ้าย (O ทางซ้าย, M ทางขวา) และมีกำลังส่องสว่างจริงเพิ่มขึ้นจากล่างขึ้นบน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 112,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ดาวฤกษ์ A และ B เกิดพร้อมกัน ปัจจุบัน A เป็นดาวยักษ์แดงแล้วแต่ B ยังอยู่แถบลำดับหลัก ข้อใดถูกต้อง",
    "options": [
      "ดาว A มีมวลน้อยกว่าจึงหมดเชื้อเพลิงเร็วกว่า",
      "ดาว B มีมวลมากกว่าจึงมีอายุขัยยาวนานกว่า",
      "ดาว A และ B มีมวลตั้งต้นเท่ากันทุกประการ",
      "ดาว A มีมวลมากกว่าจึงมีอายุขัยสั้นกว่ามาก"
    ],
    "answer": "ดาว A มีมวลมากกว่าจึงมีอายุขัยสั้นกว่ามาก",
    "explanation": "ดาวฤกษ์ที่มีมวลตั้งต้นมากจะมีแรงโน้มถ่วงและอุณหภูมิแกนกลางสูง อัตราฟิวชันจึงสูงมากจนผลาญเชื้อเพลิงหมดเร็วกว่าและวิวัฒนาการออกจากแถบลำดับหลักก่อน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 113,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "เมื่อดาวฤกษ์มวลปานกลางอย่างดวงอาทิตย์วิวัฒนาการจากแถบลำดับหลักไปเป็นดาวยักษ์แดง สมบัติเปลี่ยนอย่างไร",
    "options": [
      "อุณหภูมิพื้นผิวลดลงแต่รัศมีของดาวขยายใหญ่ขึ้น",
      "อุณหภูมิพื้นผิวเพิ่มขึ้นและรัศมีของดาวเล็กลง",
      "อุณหภูมิพื้นผิวเพิ่มขึ้นและรัศมีขยายใหญ่ขึ้น",
      "อุณหภูมิพื้นผิวลดลงและรัศมีของดาวเล็กลง"
    ],
    "answer": "อุณหภูมิพื้นผิวลดลงแต่รัศมีของดาวขยายใหญ่ขึ้น",
    "explanation": "เมื่อเปลือกนอกขยายตัวเป็นดาวยักษ์แดง พื้นที่ผิวจะใหญ่ขึ้นมากแต่เย็นลง ดาวจึงเลื่อนขึ้นไปทางขวาบนของแผนภาพ H–R",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 114,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ข้อใดจับคู่มวลตั้งต้นของวัตถุดาวกับจุดจบในช่วงท้ายชีวิตได้ถูกต้องตามลำดับ",
    "options": [
      "\\(0.05 M_\\odot\\) → ดาวแคระขาว, \\(2 M_\\odot\\) → ดาวนิวตรอน",
      "\\(0.05 M_\\odot\\) → ดาวแคระน้ำตาล, \\(2 M_\\odot\\) → ดาวแคระขาว",
      "\\(0.05 M_\\odot\\) → หลุมดำ, \\(2 M_\\odot\\) → ดาวแคระขาว",
      "\\(0.05 M_\\odot\\) → ดาวแคระน้ำตาล, \\(2 M_\\odot\\) → หลุมดำ"
    ],
    "answer": "\\(0.05 M_\\odot\\) → ดาวแคระน้ำตาล, \\(2 M_\\odot\\) → ดาวแคระขาว",
    "explanation": "มวลต่ำกว่า \\(0.08 M_\\odot\\) จุดฟิวชันไฮโดรเจนไม่ติดเป็นดาวแคระน้ำตาล มวลราว \\(0.5–8 M_\\odot\\) จบเป็นเนบิวลาดาวเคราะห์และดาวแคระขาว ส่วนมวลมากจึงเกิดซูเปอร์โนวาเป็นดาวนิวตรอนหรือหลุมดำ",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 115,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "เหตุใดดาวฤกษ์มวลมากจึงเกิดการยุบตัวและระเบิดเป็นซูเปอร์โนวาเมื่อแกนกลางกลายเป็นธาตุเหล็ก",
    "options": [
      "เพราะเหล็กจุดฟิวชันต่อเนื่องได้จนพลังงานเกินขีด",
      "เพราะเหล็กเป็นแก๊สเบาที่ดันเปลือกนอกกระจายออก",
      "เพราะฟิวชันเหล็กไม่สร้างพลังงานพยุงแรงโน้มถ่วง",
      "เพราะเหล็กดูดซับแสงจากดาวข้างเคียงจนระเบิด"
    ],
    "answer": "เพราะฟิวชันเหล็กไม่สร้างพลังงานพยุงแรงโน้มถ่วง",
    "explanation": "เหล็กมีพลังงานยึดเหนี่ยวต่อนิวคลีออนสูงสุด ปฏิกิริยาฟิวชันเหล็กจึงเป็นการดูดพลังงาน แรงดันภายในหายไปทันทีทำให้แกนกลางยุบตัวและเกิดการระเบิดซูเปอร์โนวา",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 116,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ธาตุที่หนักกว่าเหล็ก (เช่น ทองคำ และยูเรเนียม) ส่วนใหญ่ถูกสร้างขึ้นจากกระบวนการใด",
    "options": [
      "การสังเคราะห์นิวเคลียสในนาทีแรกหลังบิกแบง",
      "ปฏิกิริยาฟิวชันในแกนกลางดวงอาทิตย์ปัจจุบัน",
      "การเย็นตัวของดาวแคระขาวในช่วงท้ายของชีวิต",
      "การระเบิดซูเปอร์โนวาและการชนของดาวนิวตรอน"
    ],
    "answer": "การระเบิดซูเปอร์โนวาและการชนของดาวนิวตรอน",
    "explanation": "ธาตุหนักกว่าเหล็กไม่สามารถสร้างจากฟิวชันปกติในแกนดาวได้ แต่เกิดขึ้นจากการจับนิวตรอนอย่างรวดเร็วในซูเปอร์โนวาและการรวมตัวของดาวนิวตรอน",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 117,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ปรากฏการณ์ช่วงท้ายชีวิตของดาวฤกษ์มวลคล้ายดวงอาทิตย์ (\\(1 M_\\odot\\)) คือข้อใด",
    "options": [
      "พ่นเปลือกนอกเป็นเนบิวลาดาวเคราะห์เหลือดาวแคระขาว",
      "ระเบิดเป็นซูเปอร์โนวาแล้วเหลือดาวนิวตรอนหมุนเร็ว",
      "ยุบตัวลงโดยตรงกลายเป็นหลุมดำมวลยิ่งยวดทันที",
      "ระเบิดหายไปทั้งหมดโดยไม่เหลือซากวัตถุใด ๆ เลย"
    ],
    "answer": "พ่นเปลือกนอกเป็นเนบิวลาดาวเคราะห์เหลือดาวแคระขาว",
    "explanation": "ดาวมวลต่ำถึงปานกลางไม่ระเบิดเป็นซูเปอร์โนวา แต่จะค่อย ๆ พ่นเปลือกนอกออกเป็นเนบิวลาดาวเคราะห์ (Planetary Nebula) และทิ้งแกนคาร์บอน–ออกซิเจนเป็นดาวแคระขาว",
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 118,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "กลุ่มดาวคู่ใดที่นิยมใช้เป็นแนวอ้างอิงในการค้นหาตำแหน่งของดาวเหนือบนท้องฟ้าทิศเหนือ",
    "options": [
      "กลุ่มดาวนายพรานและกลุ่มดาวแมงป่อง",
      "กลุ่มดาวหมีใหญ่และกลุ่มดาวค้างคาว",
      "กลุ่มดาวกางเขนใต้และกลุ่มดาวคนคู่",
      "กลุ่มดาวสิงโตและกลุ่มดาวหมาใหญ่"
    ],
    "answer": "กลุ่มดาวหมีใหญ่และกลุ่มดาวค้างคาว",
    "explanation": "ดาวเหนืออยู่ใกล้ขั้วฟ้าเหนือ สามารถหาได้จากดาวชี้สองดวงหน้ากระบวยของกลุ่มดาวหมีใหญ่ (Merak → Dubhe) หรือจากแนวชี้เปิดด้านหน้าของกลุ่มดาวค้างคาวรูปตัว W" + PLANISPHERE_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 119,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "หากผู้สังเกตเดินทางจากประเทศไทยขึ้นไปยังประเทศทางซีกโลกเหนือที่ละติจูดสูงขึ้น มุมเงยของดาวเหนือจะเป็นอย่างไร",
    "options": [
      "มุมเงยลดลงจนตกลงไปต่ำกว่าเส้นขอบฟ้า",
      "มุมเงยคงเดิมที่ประมาณ 15 องศาตลอดเวลา",
      "มุมเงยเพิ่มขึ้นตามค่าละติจูดของผู้สังเกต",
      "ดาวเหนือจะย้ายไปอยู่เหนือขอบฟ้าทิศใต้"
    ],
    "answer": "มุมเงยเพิ่มขึ้นตามค่าละติจูดของผู้สังเกต",
    "explanation": "ในซีกโลกเหนือ มุมเงยของดาวเหนือมีค่าประมาณเท่ากับละติจูดเหนือของผู้สังเกต (\\(\\text{Alt}_{\\text{Polaris}} \\approx \\phi_N\\)) เมื่อเดินทางขึ้นเหนือ มุมเงยจึงสูงขึ้น" + SPHERICAL_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  },
  {
    "number": 120,
    "type": "question",
    "remedialTopic": "แผนภาพ H–R วิวัฒนาการดาวฤกษ์ และมุมเงยดาวเหนือ",
    "question": "ผู้สังเกตที่อยู่ที่เส้นศูนย์สูตร (\\(0^\\circ\\)) จะสังเกตเห็นดาวเหนืออยู่ที่ตำแหน่งใดบนทรงกลมท้องฟ้า",
    "options": [
      "อยู่ตรงจุดเหนือศีรษะพอดีที่มุมเงย 90 องศา",
      "อยู่สูงจากขอบฟ้าทิศเหนือ 45 องศาพอดี",
      "ไม่สามารถเห็นได้เพราะอยู่ฝั่งทิศใต้เสมอ",
      "อยู่บริเวณเส้นขอบฟ้าทางทิศเหนือที่ 0 องศา"
    ],
    "answer": "อยู่บริเวณเส้นขอบฟ้าทางทิศเหนือที่ 0 องศา",
    "explanation": "ที่เส้นศูนย์สูตรละติจูด \\(0^\\circ\\) ขั้วฟ้าเหนือ (และดาวเหนือ) จะอยู่ติดเส้นขอบฟ้าทิศเหนือพอดีที่มุมเงย \\(0^\\circ\\)" + SPHERICAL_SIM_LINK,
    "subCategory": { "main": MAIN_CATEGORY, "specific": SPECIFIC_TOPIC }
  }
];
