/**
 * @fileoverview ชุดข้อสอบซ่อมวิชาฟิสิกส์ ม.4
 * @id phy_m4_ch5-re3
 * @description บทที่ 5: งานและพลังงาน (สอบซ่อมครั้งที่ 3 - เครื่องกลอย่างง่ายครบทั้ง 6 แบบ - เติมตัวเลข 60 ข้อ)
 * @version 1.0.0
 */

const MAIN_CATEGORY = "บทที่ 5: งานและพลังงาน";
const SPECIFIC_TOPIC = "ซ่อมบทที่ 5 ครั้งที่ 3";

export const quizItems = [
  // =========================================================================
  // กลุ่มที่ 1: คาน (Lever) (ข้อ 1 - 10)
  // =========================================================================
  {
    "number": 1,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คานอันดับ 1 ที่ไม่คิดน้ำหนักคาน มีความยาวแขนของแรงพยายาม \\(1.8\\text{ m}\\) และความยาวแขนของแรงต้านทาน \\(0.3\\text{ m}\\) จงหาการได้เปรียบเชิงกลทางทฤษฎี (\\(I.M.A.\\)) ของคานนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 6,
    "unit": "",
    "hint": "ใช้สูตรการได้เปรียบเชิงกลทางทฤษฎีของคาน \\(I.M.A. = \\frac{L_E}{L_W}\\)",
    "explanation": "จาก \\(I.M.A. = \\frac{L_E}{L_W} = \\frac{1.8}{0.3} = 6\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 2,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "ใช้คานอันดับ 1 (ไม่คิดน้ำหนักคาน) งัดก้อนหินหนัก \\(W = 600\\text{ N}\\) ซึ่งวางห่างจากจุดหมุน \\(0.5\\text{ m}\\) โดยออกแรงกดที่ปลายอีกข้างซึ่งห่างจากจุดหมุน \\(2.0\\text{ m}\\) ดังรูป จงหาขนาดของแรงพยายาม \\(E\\) ที่น้อยที่สุดในการงัดก้อนหิน (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q2.svg' alt='แผนภาพคานอันดับ 1 งัดก้อนหินหนัก 600 N' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 150,
    "unit": "N",
    "hint": "ใช้หลักการงานหรือสมดุลโมเมนต์ของคาน: \\(E \\cdot L_E = W \\cdot L_W\\)",
    "explanation": "จาก \\(E \\cdot L_E = W \\cdot L_W \\implies E(2.0) = (600)(0.5) \\implies E = \\frac{300}{2.0} = 150\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 3,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "รถเข็นทราย (คานอันดับ 2) มีระยะจากแกนล้อ (จุดหมุน) ถึงด้ามมือจับเท่ากับ \\(1.5\\text{ m}\\) หากบรรทุกทรายหนัก \\(450\\text{ N}\\) โดยมีจุดศูนย์ถ่วงของทรายห่างจากแกนล้อ \\(0.5\\text{ m}\\) (ไม่คิดน้ำหนักตัวรถเข็น) คนงานต้องออกแรงยกที่ด้ามมือจับกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 150,
    "unit": "N",
    "hint": "คานอันดับ 2 มีแรงต้านทานอยู่ระหว่างจุดหมุนกับแรงพยายาม ใช้ \\(E \\cdot L_E = W \\cdot L_W\\)",
    "explanation": "จาก \\(E(1.5) = (450)(0.5) \\implies E = \\frac{225}{1.5} = 150\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 4,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "ใช้คานอันดับ 2 (ไม่คิดน้ำหนักคาน) ยกวัตถุหนัก \\(800\\text{ N}\\) ซึ่งวางห่างจากจุดหมุน \\(0.4\\text{ m}\\) หากออกแรงพยายาม \\(160\\text{ N}\\) ความยาวแขนของแรงพยายามต้องมีค่ากี่เมตร (ตอบเป็นจำนวนเต็ม ในหน่วย m)",
    "answer": 2,
    "unit": "m",
    "hint": "ตั้งสมการ \\(E \\cdot L_E = W \\cdot L_W\\) แล้วย้ายข้างหา \\(L_E\\)",
    "explanation": "จาก \\(E \\cdot L_E = W \\cdot L_W \\implies (160)L_E = (800)(0.4) \\implies L_E = \\frac{320}{160} = 2\\text{ m}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 5,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คีมคีบถ่าน (คานอันดับ 3) ยาว \\(25\\text{ cm}\\) โดยมีจุดหมุนอยู่ที่ปลายด้านหนึ่ง หากออกแรงบีบ \\(40\\text{ N}\\) ที่ตำแหน่งห่างจากจุดหมุน \\(10\\text{ cm}\\) จงหาแรงคีบที่เกิดขึ้นบริเวณปลายคีม (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 16,
    "unit": "N",
    "hint": "คานอันดับ 3 มีแรงพยายามอยู่ระหว่างจุดหมุนกับแรงต้านทาน ใช้ \\(E \\cdot L_E = W \\cdot L_W\\)",
    "explanation": "จาก \\(E \\cdot L_E = W \\cdot L_W \\implies (40)(10) = W(25) \\implies W = \\frac{400}{25} = 16\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 6,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คานอันดับ 1 (ไม่คิดน้ำหนักคาน) มีความยาวทั้งหมด \\(3.0\\text{ m}\\) ใช้ยกวัตถุหนัก \\(900\\text{ N}\\) ด้วยแรงพยายาม \\(300\\text{ N}\\) โดยวางวัตถุไว้ที่ปลายด้านหนึ่งและออกแรงพยายามที่ปลายอีกด้านหนึ่ง จงหาระยะจากจุดหมุนถึงปลายด้านที่ออกแรงพยายาม (ตอบเป็นทศนิยม 2 ตำแหน่ง ในหน่วย m)",
    "answer": 2.25,
    "unit": "m",
    "decimalPlaces": 2,
    "tolerance": 0.02,
    "hint": "ให้ \\(L_E + L_W = 3.0\\) และจาก \\(300 L_E = 900 L_W\\) จะได้ \\(L_E = 3 L_W\\)",
    "explanation": "1. จาก \\(E L_E = W L_W \\implies 300 L_E = 900 L_W \\implies L_E = 3 L_W\\).<br>2. เนื่องจาก \\(L_E + L_W = 3.0\\text{ m} \\implies 4 L_W = 3.0 \\implies L_W = 0.75\\text{ m}\\).<br>3. ดังนั้น \\(L_E = 3(0.75) = 2.25\\text{ m}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 7,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คานอันดับ 1 ชุดหนึ่งมีแขนของแรงพยายามยาว \\(2.0\\text{ m}\\) และแขนของแรงต้านทานยาว \\(0.4\\text{ m}\\) แต่ในการใช้งานจริงต้องออกแรงพยายาม \\(250\\text{ N}\\) เพื่อยกวัตถุหนัก \\(1{,}000\\text{ N}\\) จงหาประสิทธิภาพของคานนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 80,
    "unit": "%",
    "hint": "หา \\(M.A. = \\frac{W}{E}\\) และ \\(I.M.A. = \\frac{L_E}{L_W}\\) แล้วคำนวณ \\(\\eta = \\frac{M.A.}{I.M.A.} \\times 100\\%\\)",
    "explanation": "1. \\(I.M.A. = \\frac{2.0}{0.4} = 5\\).<br>2. \\(M.A. = \\frac{1000}{250} = 4\\).<br>3. ประสิทธิภาพ \\(\\eta = \\frac{4}{5} \\times 100\\% = 80\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 8,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คานอันดับ 1 มีแขนของแรงพยายามยาว \\(2.4\\text{ m}\\) แขนของแรงต้านทานยาว \\(0.4\\text{ m}\\) และมีประสิทธิภาพ \\(75\\%\\) หากต้องการยกวัตถุหนัก \\(900\\text{ N}\\) ต้องออกแรงพยายามกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 200,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{L_E}{L_W}\\) แล้วหา \\(M.A. = \\eta \\times I.M.A.\\) จากนั้นคำนวณ \\(E = \\frac{W}{M.A.}\\)",
    "explanation": "1. \\(I.M.A. = \\frac{2.4}{0.4} = 6\\).<br>2. \\(M.A. = 0.75 \\times 6 = 4.5\\).<br>3. แรงพยายาม \\(E = \\frac{W}{M.A.} = \\frac{900}{4.5} = 200\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 9,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "คานสม่ำเสมอยาว \\(2.0\\text{ m}\\) หนัก \\(60\\text{ N}\\) วางพาดบนจุดหมุนซึ่งอยู่ห่างจากปลาย \\(A\\) เป็นระยะ \\(0.5\\text{ m}\\) หากแขวนวัตถุหนัก \\(300\\text{ N}\\) ไว้ที่ปลาย \\(A\\) ต้องออกแรงกดลงในแนวดิ่งที่ปลาย \\(B\\) กี่นิวตันเพื่อให้คานสมดุลในแนวระดับ (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 80,
    "unit": "N",
    "hint": "น้ำหนักคาน \\(60\\text{ N}\\) กระทำที่กึ่งกลางคาน (ห่างจุดหมุนไปทางปลาย \\(B\\) เท่ากับ \\(0.5\\text{ m}\\)) ตั้งสมดุลโมเมนต์รอบจุดหมุน",
    "explanation": "จุดศูนย์ถ่วงของคานอยู่ที่กึ่งกลาง (ห่างจุดหมุนไปทาง \\(B\\) เท่ากับ \\(1.0 - 0.5 = 0.5\\text{ m}\\) ส่วนปลาย \\(B\\) ห่างจุดหมุน \\(1.5\\text{ m}\\)).<br>จาก \\(\\Sigma M_{\\text{ทวน}} = \\Sigma M_{\\text{ตาม}} \\implies (300)(0.5) = (60)(0.5) + E(1.5) \\implies 150 = 30 + 1.5E \\implies E = 80\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 10,
    "type": "fill-in-number",
    "remedialTopic": "คาน (Lever)",
    "question": "ใช้คานงัดก้อนหินหนัก \\(480\\text{ N}\\) ให้ยกขึ้นสูง \\(0.2\\text{ m}\\) โดยต้องออกแรงกดปลายคาน \\(160\\text{ N}\\) ลงมาเป็นระยะทาง \\(0.8\\text{ m}\\) จงหาประสิทธิภาพของคานนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 75,
    "unit": "%",
    "hint": "ใช้ \\(\\eta = \\frac{W_{\\text{out}}}{W_{\\text{in}}} \\times 100\\% = \\frac{W s_W}{E s_E} \\times 100\\%\\)",
    "explanation": "1. งานที่ได้: \\(W_{\\text{out}} = (480)(0.2) = 96\\text{ J}\\).<br>2. งานที่ให้: \\(W_{\\text{in}} = (160)(0.8) = 128\\text{ J}\\).<br>3. ประสิทธิภาพ \\(\\eta = \\frac{96}{128} \\times 100\\% = 75\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },

  // =========================================================================
  // กลุ่มที่ 2: รอก (Pulley) (ข้อ 11 - 20)
  // =========================================================================
  {
    "number": 11,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ใช้รอกเดี่ยวตายตัวลื่นยกถังปูนมวล \\(25\\text{ kg}\\) ขึ้นสูง \\(4\\text{ m}\\) ด้วยอัตราเร็วคงตัว ต้องออกแรงดึงเชือกกี่นิวตัน (กำหนด \\(g = 10\\text{ m/s}^2\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 250,
    "unit": "N",
    "hint": "รอกเดี่ยวตายตัวไม่ผ่อนแรง (\\(I.M.A. = 1\\)) แต่ช่วยเปลี่ยนทิศทางของแรง ดังนั้น \\(E = W = mg\\)",
    "explanation": "สำหรับรอกเดี่ยวตายตัวลื่น \\(E = W = mg = (25)(10) = 250\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 12,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ใช้รอกเดี่ยวเคลื่อนที่ลื่น (ไม่คิดน้ำหนักรอก) ยกกล่องสินค้าหนัก \\(360\\text{ N}\\) ขึ้นในแนวดิ่งด้วยอัตราเร็วคงตัว ต้องออกแรงดึงปลายเชือกกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 180,
    "unit": "N",
    "hint": "รอกเดี่ยวเคลื่อนที่มีเชือก 2 เส้นช่วยรับน้ำหนัก ดังนั้น \\(E = \\frac{W}{2}\\)",
    "explanation": "จากรอกเดี่ยวเคลื่อนที่อุดมคติ \\(E = \\frac{W}{2} = \\frac{360}{2} = 180\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 13,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ใช้รอกเดี่ยวเคลื่อนที่ซึ่งตัวรอกมีน้ำหนัก \\(20\\text{ N}\\) (ไม่คิดแรงเสียดทาน) ยกวัตถุหนัก \\(240\\text{ N}\\) ขึ้นในแนวดิ่งด้วยอัตราเร็วคงตัว ต้องออกแรงดึงปลายเชือกกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 130,
    "unit": "N",
    "hint": "เชือกทั้ง 2 เส้นต้องรับน้ำหนักของวัตถุรวมกับน้ำหนักของตัวรอก: \\(2E = W + W_{\\text{รอก}}\\)",
    "explanation": "จาก \\(2E = W + W_{\\text{รอก}} \\implies E = \\frac{240 + 20}{2} = \\frac{260}{2} = 130\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 14,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ใช้รอกเดี่ยวเคลื่อนที่ลื่น (ไม่คิดน้ำหนักรอก) ยกถังสีขึ้นในแนวดิ่งสูง \\(3.5\\text{ m}\\) จะต้องออกแรงดึงปลายเชือกขึ้นไปเป็นระยะทางกี่เมตร (ตอบเป็นจำนวนเต็ม ในหน่วย m)",
    "answer": 7,
    "unit": "m",
    "hint": "รอกเดี่ยวเคลื่อนที่มี \\(I.M.A. = 2\\) จึงต้องดึงเชือกเป็นระยะ \\(s_E = 2 s_W\\)",
    "explanation": "จาก \\(s_E = 2 s_W = 2(3.5) = 7\\text{ m}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 15,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ใช้ระบบรอกพวงตลับที่มีเส้นเชือกรับน้ำหนักจำนวน \\(4\\) เส้น (ไม่คิดน้ำหนักรอกและแรงเสียดทาน) ยกวัตถุหนัก \\(W = 800\\text{ N}\\) ดังรูป ต้องออกแรงดึงเชือก \\(E\\) กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q15.svg' alt='แผนภาพรอกพวงตลับ 4 เส้นยกน้ำหนัก 800 N' class='max-w-xs w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 200,
    "unit": "N",
    "hint": "รอกพวงตลับที่มีเชือกรับน้ำหนัก \\(n\\) เส้น จะผ่อนแรง \\(n\\) เท่า: \\(E = \\frac{W}{n}\\)",
    "explanation": "เนื่องจากมีเชือกช่วยรับน้ำหนัก \\(4\\) เส้น ดังนั้น \\(E = \\frac{W}{4} = \\frac{800}{4} = 200\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 16,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ระบบรอกพวงระบบที่ 1 ประกอบด้วยรอกเดี่ยวเคลื่อนที่ \\(3\\) ตัวต่ออนุกรมกัน โดยเชือกทุกเส้นอยู่ในแนวดิ่ง (ไม่คิดน้ำหนักรอกและแรงเสียดทาน) ใช้ยกวัตถุหนัก \\(640\\text{ N}\\) ต้องออกแรงดึงเชือกกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 80,
    "unit": "N",
    "hint": "รอกพวงระบบที่ 1 ที่มีรอกเคลื่อนที่ \\(n\\) ตัว จะผ่อนแรง \\(2^n\\) เท่า: \\(E = \\frac{W}{2^n}\\)",
    "explanation": "จาก \\(E = \\frac{W}{2^n} = \\frac{640}{2^3} = \\frac{640}{8} = 80\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 17,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ระบบรอกพวงตลับที่มีเชือกรับน้ำหนัก \\(5\\) เส้น ต้องออกแรงดึงเชือกจริง \\(200\\text{ N}\\) เพื่อยกวัตถุหนัก \\(900\\text{ N}\\) ขึ้นด้วยอัตราเร็วคงตัว จงหาประสิทธิภาพของระบบรอกนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 90,
    "unit": "%",
    "hint": "หา \\(M.A. = \\frac{W}{E}\\) และ \\(I.M.A. = n = 5\\) แล้วคำนวณ \\(\\eta = \\frac{M.A.}{I.M.A.} \\times 100\\%\\)",
    "explanation": "1. \\(I.M.A. = 5\\) และ \\(M.A. = \\frac{900}{200} = 4.5\\).<br>2. ประสิทธิภาพ \\(\\eta = \\frac{4.5}{5} \\times 100\\% = 90\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 18,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ระบบรอกพวงตลับที่มีเชือกรับน้ำหนัก \\(4\\) เส้น มีประสิทธิภาพ \\(75\\%\\) หากต้องการยกเครื่องยนต์หนัก \\(1{,}200\\text{ N}\\) ต้องออกแรงดึงเชือกกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 400,
    "unit": "N",
    "hint": "หา \\(M.A. = \\eta \\times I.M.A. = 0.75 \\times 4\\) แล้วคำนวณ \\(E = \\frac{W}{M.A.}\\)",
    "explanation": "1. \\(M.A. = 0.75 \\times 4 = 3\\).<br>2. แรงดึงเชือก \\(E = \\frac{1200}{3} = 400\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 19,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ระบบรอกพวงตลับที่มีเชือกรับน้ำหนัก \\(6\\) เส้น หากออกแรงดึงเชือก \\(200\\text{ N}\\) เป็นระยะทาง \\(12\\text{ m}\\) เพื่อยกวัตถุหนัก \\(720\\text{ N}\\) ขึ้นในแนวดิ่ง จงหาประสิทธิภาพของระบบรอกนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 60,
    "unit": "%",
    "hint": "ระยะที่วัตถุขึ้นคือ \\(s_W = \\frac{s_E}{6} = 2\\text{ m}\\) จากนั้นหา \\(\\eta = \\frac{W s_W}{E s_E} \\times 100\\%\\)",
    "explanation": "1. ระยะยกวัตถุ \\(s_W = \\frac{12}{6} = 2\\text{ m}\\).<br>2. งานที่ได้ \\(W_{\\text{out}} = (720)(2) = 1{,}440\\text{ J}\\) และงานที่ให้ \\(W_{\\text{in}} = (200)(12) = 2{,}400\\text{ J}\\).<br>3. ประสิทธิภาพ \\(\\eta = \\frac{1440}{2400} \\times 100\\% = 60\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 20,
    "type": "fill-in-number",
    "remedialTopic": "รอก (Pulley)",
    "question": "ระบบรอกพวงระบบที่ 1 ประกอบด้วยรอกเดี่ยวเคลื่อนที่ \\(2\\) ตัวต่ออนุกรมกัน โดยเชือกทุกเส้นอยู่ในแนวดิ่ง และรอกแต่ละตัวมีน้ำหนัก \\(10\\text{ N}\\) (ไม่คิดแรงเสียดทาน) ใช้ยกวัตถุหนัก \\(150\\text{ N}\\) ต้องออกแรงดึงเชือกที่รอกตัวบนกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 45,
    "unit": "N",
    "hint": "คิดทีละรอกจากล่างขึ้นบน: รอกตัวล่างรับ \\(150 + 10\\) ส่วนรอกตัวบนรับแรงตึงเชือกจากตัวล่างบวกน้ำหนักรอกตัวบน \\(10\\text{ N}\\)",
    "explanation": "1. รอกตัวล่าง: แรงตึงเชือก \\(T_1 = \\frac{150 + 10}{2} = 80\\text{ N}\\).<br>2. รอกตัวบน: แรงดึง \\(E = \\frac{T_1 + 10}{2} = \\frac{80 + 10}{2} = 45\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },

  // =========================================================================
  // กลุ่มที่ 3: พื้นเอียง (Inclined Plane) (ข้อ 21 - 30)
  // =========================================================================
  {
    "number": 21,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "พื้นเอียงลื่นแผ่นหนึ่งยาว \\(6\\text{ m}\\) และสูง \\(1.5\\text{ m}\\) จงหาการได้เปรียบเชิงกลทางทฤษฎี (\\(I.M.A.\\)) ของพื้นเอียงนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 4,
    "unit": "",
    "hint": "ใช้สูตร \\(I.M.A. = \\frac{L}{h}\\)",
    "explanation": "จาก \\(I.M.A. = \\frac{L}{h} = \\frac{6}{1.5} = 4\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 22,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ดึงลังสินค้าหนัก \\(400\\text{ N}\\) ขึ้นไปตามพื้นเอียงลื่นยาว \\(5\\text{ m}\\) สูง \\(2\\text{ m}\\) ด้วยอัตราเร็วคงตัว ต้องออกแรงดึงขนานกับพื้นเอียงกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 160,
    "unit": "N",
    "hint": "ใช้หลักการงานบนพื้นเอียงลื่น: \\(E \\cdot L = W \\cdot h\\)",
    "explanation": "จาก \\(E \\cdot L = W \\cdot h \\implies E(5) = (400)(2) \\implies E = \\frac{800}{5} = 160\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 23,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ออกแรง \\(120\\text{ N}\\) ขนานกับพื้นเอียงผลักถังน้ำมันหนัก \\(600\\text{ N}\\) ขึ้นตามพื้นเอียงลื่นที่สูง \\(1.8\\text{ m}\\) ด้วยอัตราเร็วคงตัว พื้นเอียงนี้ต้องมีความยาวกี่เมตร (ตอบเป็นจำนวนเต็ม ในหน่วย m)",
    "answer": 9,
    "unit": "m",
    "hint": "ตั้งสมการ \\(E \\cdot L = W \\cdot h\\) แล้วย้ายข้างหาความยาว \\(L\\)",
    "explanation": "จาก \\(E \\cdot L = W \\cdot h \\implies (120)L = (600)(1.8) \\implies L = \\frac{1080}{120} = 9\\text{ m}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 24,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ดึงลังหนัก \\(W = 500\\text{ N}\\) ขึ้นไปตามพื้นเอียงขรุขระยาว \\(L = 8\\text{ m}\\) สูง \\(h = 2\\text{ m}\\) ด้วยอัตราเร็วคงตัว โดยมีแรงเสียดทานคงตัว \\(f = 25\\text{ N}\\) ดังรูป ต้องออกแรงดึง \\(E\\) ขนานกับพื้นเอียงกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q24.svg' alt='แผนภาพพื้นเอียงขรุขระยาว 8 m สูง 2 m' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 150,
    "unit": "N",
    "hint": "งานที่ให้ต้องเท่ากับงานยกน้ำหนักบวกงานต้านแรงเสียดทาน: \\(E \\cdot L = W \\cdot h + f \\cdot L\\)",
    "explanation": "จาก \\(E \\cdot L = W \\cdot h + f \\cdot L \\implies E(8) = (500)(2) + (25)(8) = 1{,}000 + 200 = 1{,}200 \\implies E = 150\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 25,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ออกแรง \\(200\\text{ N}\\) ขนานกับพื้นเอียงดึงลังหนัก \\(850\\text{ N}\\) ขึ้นตามพื้นเอียงขรุขระยาว \\(10\\text{ m}\\) สูง \\(2\\text{ m}\\) ด้วยอัตราเร็วคงตัว จงหาประสิทธิภาพของพื้นเอียงนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 85,
    "unit": "%",
    "hint": "ใช้ \\(\\eta = \\frac{W \\cdot h}{E \\cdot L} \\times 100\\%\\)",
    "explanation": "จาก \\(\\eta = \\frac{W \\cdot h}{E \\cdot L} \\times 100\\% = \\frac{(850)(2)}{(200)(10)} \\times 100\\% = \\frac{1700}{2000} \\times 100\\% = 85\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 26,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "พื้นเอียงยาว \\(5\\text{ m}\\) สูง \\(2\\text{ m}\\) มีประสิทธิภาพ \\(80\\%\\) หากต้องการดึงกล่องหนัก \\(600\\text{ N}\\) ขึ้นไปตามพื้นเอียงด้วยอัตราเร็วคงตัว ต้องออกแรงดึงขนานกับพื้นเอียงกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 300,
    "unit": "N",
    "hint": "แทนค่าใน \\(\\frac{Wh}{EL} = 0.80\\) แล้วแก้หาแรง \\(E\\)",
    "explanation": "จาก \\(\\frac{W h}{E L} = 0.80 \\implies \\frac{(600)(2)}{E(5)} = 0.80 \\implies \\frac{1200}{5E} = 0.80 \\implies E = \\frac{1200}{4} = 300\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 27,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "พื้นเอียงขรุขระทำมุม \\(37^\\circ\\) กับแนวระดับ มีสัมประสิทธิ์ความเสียดทานจลน์ \\(\\mu_k = 0.25\\) จงหาประสิทธิภาพของพื้นเอียงนี้เมื่อออกแรงดึงขนานกับพื้นเอียงให้วัตถุขึ้นด้วยอัตราเร็วคงตัว (กำหนด \\(\\sin 37^\\circ = 0.6\\), \\(\\cos 37^\\circ = 0.8\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 75,
    "unit": "%",
    "hint": "แรงดึงขึ้นคือ \\(E = W(\\sin 37^\\circ + \\mu_k\\cos 37^\\circ)\\) และประสิทธิภาพคือ \\(\\eta = \\frac{\\sin 37^\\circ}{\\sin 37^\\circ + \\mu_k\\cos 37^\\circ} \\times 100\\%\\)",
    "explanation": "จาก \\(\\eta = \\frac{W\\sin 37^\\circ}{W(\\sin 37^\\circ + \\mu_k\\cos 37^\\circ)} \\times 100\\% = \\frac{0.6}{0.6 + (0.25)(0.8)} \\times 100\\% = \\frac{0.6}{0.8} \\times 100\\% = 75\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 28,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ออกแรงขนานพื้นเอียง \\(350\\text{ N}\\) ลากวัตถุหนัก \\(500\\text{ N}\\) ขึ้นไปตามพื้นเอียงยาว \\(6\\text{ m}\\) สูง \\(3\\text{ m}\\) ด้วยอัตราเร็วคงตัว จงหาขนาดของแรงเสียดทานที่กระทำต่อวัตถุบนพื้นเอียง (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 100,
    "unit": "N",
    "hint": "ใช้ \\(E \\cdot L = W \\cdot h + f \\cdot L\\) หรือ \\(E = W\\frac{h}{L} + f\\)",
    "explanation": "จาก \\(E = W\\frac{h}{L} + f \\implies 350 = (500)\\left(\\frac{3}{6}\\right) + f \\implies 350 = 250 + f \\implies f = 100\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 29,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "ใช้แรง \\(200\\text{ N}\\) ขนานกับพื้นเอียงลากกล่องหนัก \\(600\\text{ N}\\) ขึ้นตามพื้นเอียงขรุขระยาว \\(8\\text{ m}\\) สูง \\(2\\text{ m}\\) จนถึงยอดพื้นเอียง จงหาการได้เปรียบเชิงกลจริง (\\(M.A.\\)) ของพื้นเอียงนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 3,
    "unit": "",
    "hint": "การได้เปรียบเชิงกลจริงคำนวณจากอัตราส่วนแรงต้านต่อแรงพยายามจริง: \\(M.A. = \\frac{W}{E}\\)",
    "explanation": "จาก \\(M.A. = \\frac{W}{E} = \\frac{600}{200} = 3\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 30,
    "type": "fill-in-number",
    "remedialTopic": "พื้นเอียง (Inclined Plane)",
    "question": "พื้นเอียงขรุขระยาว \\(10\\text{ m}\\) สูง \\(3\\text{ m}\\) มีแรงเสียดทานคงตัว \\(60\\text{ N}\\) ใช้ดึงลังหนัก \\(800\\text{ N}\\) ขึ้นจากฐานจนถึงยอดด้วยอัตราเร็วคงตัว จงหางานทั้งหมดที่ต้องให้แก่พื้นเอียง (ตอบเป็นจำนวนเต็ม ในหน่วย J)",
    "answer": 3000,
    "unit": "J",
    "hint": "งานทั้งหมดที่ให้เท่ากับงานยกขึ้นแนวดิ่งบวกงานต้านแรงเสียดทาน: \\(W_{\\text{in}} = Wh + fL\\)",
    "explanation": "จาก \\(W_{\\text{in}} = Wh + fL = (800)(3) + (60)(10) = 2{,}400 + 600 = 3{,}000\\text{ J}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },

  // =========================================================================
  // กลุ่มที่ 4: ล้อและเพลา (Wheel and Axle) (ข้อ 31 - 40)
  // =========================================================================
  {
    "number": 31,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลาชุดหนึ่งมีรัศมีของล้อ \\(36\\text{ cm}\\) และรัศมีของเพลา \\(6\\text{ cm}\\) จงหาการได้เปรียบเชิงกลทางทฤษฎี (\\(I.M.A.\\)) ของล้อและเพลานี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 6,
    "unit": "",
    "hint": "ใช้สูตร \\(I.M.A. = \\frac{R}{r}\\)",
    "explanation": "จาก \\(I.M.A. = \\frac{R}{r} = \\frac{36}{6} = 6\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 32,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "กว้านตักน้ำ (ล้อและเพลาลื่น) มีรัศมีล้อ \\(R = 40\\text{ cm}\\) และรัศมีเพลา \\(r = 10\\text{ cm}\\) ใช้ยกถังน้ำหนัก \\(W = 320\\text{ N}\\) ดังรูป ต้องออกแรงดึงเชือกที่ขอบล้อ \\(E\\) กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q32.svg' alt='แผนภาพล้อและเพลา R=40 cm, r=10 cm ยกน้ำหนัก 320 N' class='max-w-xs w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 80,
    "unit": "N",
    "hint": "ใช้หลักการงานของล้อและเพลาอุดมคติ: \\(E \\cdot R = W \\cdot r\\)",
    "explanation": "จาก \\(E \\cdot R = W \\cdot r \\implies E(40) = (320)(10) \\implies E = \\frac{3200}{40} = 80\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 33,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลาลื่นชุดหนึ่งมีเส้นผ่านศูนย์กลางของล้อ \\(60\\text{ cm}\\) และเส้นผ่านศูนย์กลางของเพลา \\(12\\text{ cm}\\) หากออกแรงหมุนที่ขอบล้อ \\(45\\text{ N}\\) จะยกวัตถุหนักได้มากที่สุดกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 225,
    "unit": "N",
    "hint": "อัตราส่วนรัศมีเท่ากับอัตราส่วนเส้นผ่านศูนย์กลาง: \\(E \\cdot D = W \\cdot d\\)",
    "explanation": "จาก \\(E \\cdot D = W \\cdot d \\implies (45)(60) = W(12) \\implies W = 45 \\times 5 = 225\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 34,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ไขควงด้ามจับ (ล้อและเพลาลื่น) มีรัศมีด้ามจับ \\(2.5\\text{ cm}\\) และรัศมีแกนเหล็ก \\(0.5\\text{ cm}\\) หากออกแรงบิดที่ด้ามจับ \\(18\\text{ N}\\) จะเกิดแรงต้านที่ผิวแกนเหล็กกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 90,
    "unit": "N",
    "hint": "ใช้ \\(E \\cdot R = W \\cdot r\\) โดย \\(R\\) คือรัศมีด้ามจับและ \\(r\\) คือรัศมีแกนเหล็ก",
    "explanation": "จาก \\(W = E\\frac{R}{r} = (18)\\left(\\frac{2.5}{0.5}\\right) = 18 \\times 5 = 90\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 35,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ต้องการออกแบบล้อและเพลาลื่นเพื่อยกวัตถุหนัก \\(750\\text{ N}\\) ด้วยแรงพยายาม \\(150\\text{ N}\\) หากเพลามีรัศมี \\(8\\text{ cm}\\) ล้อต้องมีรัศมียาวกี่เซนติเมตร (ตอบเป็นจำนวนเต็ม ในหน่วย cm)",
    "answer": 40,
    "unit": "cm",
    "hint": "ใช้ \\(E \\cdot R = W \\cdot r\\) แล้วย้ายข้างหา \\(R\\)",
    "explanation": "จาก \\((150)R = (750)(8) \\implies R = 5 \\times 8 = 40\\text{ cm}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 36,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลาชุดหนึ่งมีรัศมีล้อ \\(50\\text{ cm}\\) และรัศมีเพลา \\(10\\text{ cm}\\) ในการใช้งานจริงต้องออกแรงดึงที่ขอบล้อ \\(100\\text{ N}\\) เพื่อยกวัตถุหนัก \\(350\\text{ N}\\) จงหาประสิทธิภาพของล้อและเพลานี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 70,
    "unit": "%",
    "hint": "หา \\(I.M.A. = \\frac{R}{r}\\) และ \\(M.A. = \\frac{W}{E}\\) แล้วคำนวณ \\(\\eta = \\frac{M.A.}{I.M.A.} \\times 100\\%\\)",
    "explanation": "1. \\(I.M.A. = \\frac{50}{10} = 5\\) และ \\(M.A. = \\frac{350}{100} = 3.5\\).<br>2. ประสิทธิภาพ \\(\\eta = \\frac{3.5}{5} \\times 100\\% = 70\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 37,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลามีรัศมีล้อ \\(30\\text{ cm}\\) รัศมีเพลา \\(5\\text{ cm}\\) และมีประสิทธิภาพ \\(75\\%\\) หากต้องการยกถังน้ำหนัก \\(450\\text{ N}\\) ต้องออกแรงดึงที่ขอบล้อกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 100,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{30}{5} = 6\\) แล้วหา \\(M.A. = 0.75 \\times 6\\) เพื่อคำนวณ \\(E = \\frac{W}{M.A.}\\)",
    "explanation": "1. \\(I.M.A. = 6\\) ดังนั้น \\(M.A. = 0.75 \\times 6 = 4.5\\).<br>2. แรงพยายาม \\(E = \\frac{450}{4.5} = 100\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 38,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "พวงมาลัยรถยนต์ (ล้อและเพลา) มีเส้นผ่านศูนย์กลางพวงมาลัย \\(40\\text{ cm}\\) และเส้นผ่านศูนย์กลางแกนพวงมาลัย \\(4\\text{ cm}\\) หากมีประสิทธิภาพ \\(80\\%\\) และคนขับออกแรงหมุนที่ขอบพวงมาลัย \\(25\\text{ N}\\) จะเกิดแรงต้านที่ผิวแกนพวงมาลัยได้สูงสุดกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 200,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{D}{d} = 10\\) แล้วหา \\(M.A. = 0.8 \\times 10\\) จากนั้นคำนวณ \\(W = M.A. \\times E\\)",
    "explanation": "1. \\(I.M.A. = \\frac{40}{4} = 10\\) ดังนั้น \\(M.A. = 0.80 \\times 10 = 8\\).<br>2. แรงต้านสูงสุด \\(W = (8)(25) = 200\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 39,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลามีรัศมีล้อ \\(28\\text{ cm}\\) และรัศมีเพลา \\(7\\text{ cm}\\) หากดึงเชือกที่ขอบล้อลงมาเป็นระยะทาง \\(4.8\\text{ m}\\) วัตถุที่แขวนกับเพลาจะถูกยกขึ้นสูงกี่เมตร (ตอบเป็นทศนิยม 1 ตำแหน่ง ในหน่วย m)",
    "answer": 1.2,
    "unit": "m",
    "decimalPlaces": 1,
    "tolerance": 0.05,
    "hint": "อัตราส่วนระยะเชือกเท่ากับอัตราส่วนรัศมี: \\(\\frac{s_E}{s_W} = \\frac{R}{r}\\)",
    "explanation": "จาก \\(\\frac{s_E}{s_W} = \\frac{R}{r} = \\frac{28}{7} = 4 \\implies s_W = \\frac{4.8}{4} = 1.2\\text{ m}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 40,
    "type": "fill-in-number",
    "remedialTopic": "ล้อและเพลา (Wheel and Axle)",
    "question": "ล้อและเพลาชุดหนึ่งมีเส้นผ่านศูนย์กลางของเพลา \\(14\\text{ cm}\\) เมื่อหมุนล้อครบ \\(5\\) รอบ ถังน้ำที่ผูกกับเชือกพันรอบเพลาจะถูกยกขึ้นสูงกี่เซนติเมตร (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย cm)",
    "answer": 220,
    "unit": "cm",
    "hint": "หมุน 1 รอบ เชือกพันรอบเพลาได้ความยาวเท่ากับเส้นรอบวงเพลา \\(\\pi d\\) ดังนั้น \\(5\\) รอบเท่ากับ \\(5\\pi d\\)",
    "explanation": "ระยะที่ถังน้ำยกขึ้น: \\(s_W = N \\cdot \\pi d = 5 \\times \\frac{22}{7} \\times 14 = 5 \\times 44 = 220\\text{ cm}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },

  // =========================================================================
  // กลุ่มที่ 5: ลิ่ม (Wedge) (ข้อ 41 - 50)
  // =========================================================================
  {
    "number": 41,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มเหล็กอันหนึ่งมีสันกว้าง (ความหนา) \\(5\\text{ cm}\\) และมีความสูงจากสันถึงคมลิ่ม \\(30\\text{ cm}\\) จงหาการได้เปรียบเชิงกลทางทฤษฎี (\\(I.M.A.\\)) ของลิ่มนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 6,
    "unit": "",
    "hint": "ใช้สูตร \\(I.M.A. = \\frac{H}{t}\\) โดย \\(H\\) คือความสูงลิ่มและ \\(t\\) คือความกว้างสันลิ่ม",
    "explanation": "จาก \\(I.M.A. = \\frac{H}{t} = \\frac{30}{5} = 6\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 42,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มอุดมคติ (ไม่คิดแรงเสียดทาน) มีความกว้างสัน \\(t = 4\\text{ cm}\\) และความสูง \\(H = 24\\text{ cm}\\) ใช้ตอกผ่าซุงที่มีแรงต้านด้านข้าง \\(W = 900\\text{ N}\\) ดังรูป ต้องออกแรงตอกที่สันลิ่ม \\(E\\) กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q42.svg' alt='แผนภาพลิ่มกว้างสัน 4 cm สูง 24 cm' class='max-w-xs w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 150,
    "unit": "N",
    "hint": "ใช้หลักการงานของลิ่มอุดมคติ: \\(E \\cdot H = W \\cdot t\\)",
    "explanation": "จาก \\(E \\cdot H = W \\cdot t \\implies E(24) = (900)(4) \\implies E = \\frac{3600}{24} = 150\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 43,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ตอกลิ่มอุดมคติที่มีความกว้างสัน \\(3\\text{ cm}\\) และความสูง \\(21\\text{ cm}\\) ด้วยแรงตอก \\(120\\text{ N}\\) จะเกิดแรงแยกเนื้อไม้ (แรงต้าน) กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 840,
    "unit": "N",
    "hint": "ใช้ \\(E \\cdot H = W \\cdot t\\) เพื่อหาแรงแยกเนื้อไม้ \\(W\\)",
    "explanation": "จาก \\(W = E\\frac{H}{t} = (120)\\left(\\frac{21}{3}\\right) = 120 \\times 7 = 840\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 44,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ต้องการออกแบบลิ่มอุดมคติที่มีความหนาที่สัน \\(6\\text{ cm}\\) เพื่อให้แรงตอก \\(200\\text{ N}\\) สามารถเอาชนะแรงต้านของเนื้อไม้ \\(1{,}000\\text{ N}\\) ได้ ลิ่มนี้ต้องมีความสูงกี่เซนติเมตร (ตอบเป็นจำนวนเต็ม ในหน่วย cm)",
    "answer": 30,
    "unit": "cm",
    "hint": "ตั้งสมการ \\(E \\cdot H = W \\cdot t\\) แล้วย้ายข้างหาความสูง \\(H\\)",
    "explanation": "จาก \\((200)H = (1000)(6) \\implies H = 5 \\times 6 = 30\\text{ cm}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 45,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "มีดผ่าผลไม้ (ทำหน้าที่เป็นลิ่มอุดมคติ) มีความหนาที่สันมีด \\(2\\text{ mm}\\) และความกว้างใบมีดจากสันถึงคม \\(30\\text{ mm}\\) หากออกแรงกดสันมีด \\(15\\text{ N}\\) จะเกิดแรงแยกเนื้อผลไม้กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 225,
    "unit": "N",
    "hint": "ใช้ \\(E \\cdot H = W \\cdot t\\) โดยหน่วยมิลลิเมตรจะตัดกันได้โดยตรง",
    "explanation": "จาก \\(W = E\\frac{H}{t} = (15)\\left(\\frac{30}{2}\\right) = 15 \\times 15 = 225\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 46,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มเหล็กมีสันกว้าง \\(4\\text{ cm}\\) สูง \\(20\\text{ cm}\\) ในการใช้งานจริงต้องออกแรงตอก \\(250\\text{ N}\\) เพื่อเอาชนะแรงต้าน \\(1{,}000\\text{ N}\\) จงหาประสิทธิภาพของลิ่มนี้ (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 80,
    "unit": "%",
    "hint": "หา \\(I.M.A. = \\frac{H}{t}\\) และ \\(M.A. = \\frac{W}{E}\\) แล้วคำนวณ \\(\\eta = \\frac{M.A.}{I.M.A.} \\times 100\\%\\)",
    "explanation": "1. \\(I.M.A. = \\frac{20}{4} = 5\\) และ \\(M.A. = \\frac{1000}{250} = 4\\).<br>2. ประสิทธิภาพ \\(\\eta = \\frac{4}{5} \\times 100\\% = 80\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 47,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มผ่าฟืนมีสันกว้าง \\(5\\text{ cm}\\) สูง \\(40\\text{ cm}\\) และมีประสิทธิภาพ \\(60\\%\\) หากออกแรงตอกที่สันลิ่ม \\(200\\text{ N}\\) จะเกิดแรงแยกเนื้อไม้กี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 960,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{40}{5} = 8\\) แล้วคำนวณ \\(M.A. = 0.6 \\times 8\\) และ \\(W = M.A. \\times E\\)",
    "explanation": "1. \\(I.M.A. = 8\\) ดังนั้น \\(M.A. = 0.60 \\times 8 = 4.8\\).<br>2. แรงแยกเนื้อไม้ \\(W = (4.8)(200) = 960\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 48,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มมีสันกว้าง \\(6\\text{ cm}\\) สูง \\(30\\text{ cm}\\) และมีประสิทธิภาพ \\(75\\%\\) หากต้องการเอาชนะแรงต้านของเนื้อไม้ \\(900\\text{ N}\\) ต้องออกแรงตอกที่สันลิ่มกี่นิวตัน (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 240,
    "unit": "N",
    "hint": "หา \\(M.A. = 0.75 \\times \\frac{30}{6}\\) แล้วคำนวณ \\(E = \\frac{W}{M.A.}\\)",
    "explanation": "1. \\(I.M.A. = \\frac{30}{6} = 5\\) ดังนั้น \\(M.A. = 0.75 \\times 5 = 3.75\\).<br>2. แรงตอก \\(E = \\frac{900}{3.75} = 240\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 49,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ใช้ค้อนตอกลิ่มที่มีประสิทธิภาพ \\(50\\%\\) เข้าไปในเนื้อไม้ลึก \\(16\\text{ cm}\\) ด้วยแรงเฉลี่ย \\(300\\text{ N}\\) ทำให้เนื้อไม้แยกออกจากกันกว้าง \\(4\\text{ cm}\\) จงหาขนาดของแรงต้านของเนื้อไม้ (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 600,
    "unit": "N",
    "hint": "งานที่ได้เท่ากับ \\(50\\%\\) ของงานที่ให้: \\(W \\cdot t = 0.50 (E \\cdot H)\\)",
    "explanation": "จาก \\(W \\cdot t = 0.50 (E \\cdot H) \\implies W(4) = 0.50(300)(16) = 2{,}400 \\implies W = 600\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 50,
    "type": "fill-in-number",
    "remedialTopic": "ลิ่ม (Wedge)",
    "question": "ลิ่มเหล็กมีสันกว้าง \\(4\\text{ cm}\\) สูง \\(32\\text{ cm}\\) ใช้แรงตอกจริง \\(180\\text{ N}\\) เอาชนะแรงต้านของซุง \\(900\\text{ N}\\) จงหาการได้เปรียบเชิงกลจริง (\\(M.A.\\)) ของลิ่มนี้ (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 5,
    "unit": "",
    "hint": "การได้เปรียบเชิงกลจริงหาจาก \\(M.A. = \\frac{W}{E}\\)",
    "explanation": "จาก \\(M.A. = \\frac{W}{E} = \\frac{900}{180} = 5\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },

  // =========================================================================
  // กลุ่มที่ 6: สกรู (Screw) (ข้อ 51 - 60)
  // =========================================================================
  {
    "number": 51,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูตัวหนึ่งมีแขนหมุนยาว \\(R = 21\\text{ cm}\\) และมีระยะเกลียว (pitch) \\(p = 0.6\\text{ cm}\\) จงหาการได้เปรียบเชิงกลทางทฤษฎี (\\(I.M.A.\\)) ของแม่แรงสกรูนี้ (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ไม่มีหน่วย)",
    "answer": 220,
    "unit": "",
    "hint": "ใช้สูตร \\(I.M.A. = \\frac{2\\pi R}{p}\\)",
    "explanation": "จาก \\(I.M.A. = \\frac{2\\pi R}{p} = \\frac{2 \\times \\frac{22}{7} \\times 21}{0.6} = \\frac{132}{0.6} = 220\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 52,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูอุดมคติมีแขนหมุนยาว \\(R = 35\\text{ cm}\\) และระยะเกลียว \\(p = 0.5\\text{ cm}\\) ใช้ยกรถยนต์หนัก \\(W = 8{,}800\\text{ N}\\) ดังรูป ต้องออกแรงหมุนที่ปลายแขน \\(E\\) กี่นิวตัน (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย N)<br><div class='flex justify-center my-4'><img src='../assets/images/phy_m4_ch5-re3_q52.svg' alt='แผนภาพแม่แรงสกรู แขนหมุน 35 cm ระยะเกลียว 0.5 cm' class='max-w-md w-full rounded-lg shadow-md bg-white p-2'></div>",
    "answer": 20,
    "unit": "N",
    "hint": "ใช้หลักการงานของสกรูอุดมคติเมื่อหมุนครบ 1 รอบ: \\(E \\cdot 2\\pi R = W \\cdot p\\)",
    "explanation": "1. เส้นรอบวงการหมุน: \\(2\\pi R = 2 \\times \\frac{22}{7} \\times 35 = 220\\text{ cm}\\).<br>2. จาก \\(E(220) = (8800)(0.5) = 4{,}400 \\implies E = 20\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 53,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูอุดมคติมีแขนหมุนยาว \\(R = 28\\text{ cm}\\) และระยะเกลียว \\(p = 0.8\\text{ cm}\\) หากออกแรงหมุนที่ปลายแขน \\(50\\text{ N}\\) จะยกวัตถุหนักได้มากที่สุดกี่นิวตัน (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 11000,
    "unit": "N",
    "hint": "ใช้ \\(E \\cdot 2\\pi R = W \\cdot p\\) เพื่อหาค่าน้ำหนัก \\(W\\)",
    "explanation": "1. เส้นรอบวงการหมุน: \\(2\\pi R = 2 \\times \\frac{22}{7} \\times 28 = 176\\text{ cm}\\).<br>2. จาก \\((50)(176) = W(0.8) \\implies W = \\frac{8800}{0.8} = 11{,}000\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 54,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูอุดมคติมีระยะเกลียว \\(p = 0.5\\text{ cm}\\) เมื่อออกแรงหมุน \\(25\\text{ N}\\) สามารถยกน้ำหนักได้ \\(6{,}280\\text{ N}\\) จงหาความยาวแขนหมุน \\(R\\) ของแม่แรงนี้ (กำหนด \\(\\pi = 3.14\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย cm)",
    "answer": 20,
    "unit": "cm",
    "hint": "แทนค่าลงใน \\(E \\cdot 2\\pi R = W \\cdot p\\) แล้วย้ายข้างหา \\(R\\)",
    "explanation": "จาก \\((25)(2)(3.14)R = (6280)(0.5) \\implies 157R = 3{,}140 \\implies R = 20\\text{ cm}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 55,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "ปากกาจับชิ้นงาน (สกรูอุดมคติ) มีแขนหมุนยาว \\(14\\text{ cm}\\) เมื่อออกแรงหมุน \\(15\\text{ N}\\) สามารถบีบชิ้นงานได้ด้วยแรง \\(3{,}300\\text{ N}\\) จงหาระยะเกลียว \\(p\\) ของสกรูนี้ (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นทศนิยม 1 ตำแหน่ง ในหน่วย cm)",
    "answer": 0.4,
    "unit": "cm",
    "decimalPlaces": 1,
    "tolerance": 0.02,
    "hint": "คำนวณ \\(2\\pi R\\) แล้วแก้สมการ \\(E \\cdot 2\\pi R = W \\cdot p\\) หาค่า \\(p\\)",
    "explanation": "1. \\(2\\pi R = 2 \\times \\frac{22}{7} \\times 14 = 88\\text{ cm}\\).<br>2. จาก \\((15)(88) = (3300)p \\implies p = \\frac{1320}{3300} = 0.4\\text{ cm}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 56,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูตัวหนึ่งมีระยะเกลียว \\(p = 0.4\\text{ cm}\\) หากต้องการยกรถยนต์ขึ้นสูง \\(12\\text{ cm}\\) จะต้องหมุนแขนหมุนของแม่แรงทั้งหมดกี่รอบ (ตอบเป็นจำนวนเต็ม ในหน่วย รอบ)",
    "answer": 30,
    "unit": "รอบ",
    "hint": "หมุนครบ 1 รอบ สกรูจะเลื่อนขึ้นได้เท่ากับระยะเกลียว \\(p\\) ดังนั้นจำนวนรอบ \\(N = \\frac{h}{p}\\)",
    "explanation": "จำนวนรอบที่ต้องหมุน: \\(N = \\frac{h}{p} = \\frac{12}{0.4} = 30\\text{ รอบ}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 57,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูมีแขนหมุนยาว \\(35\\text{ cm}\\) และระยะเกลียว \\(0.5\\text{ cm}\\) ในการใช้งานจริงต้องออกแรงหมุน \\(50\\text{ N}\\) เพื่อยกน้ำหนัก \\(11{,}000\\text{ N}\\) จงหาประสิทธิภาพของแม่แรงสกรูนี้ (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย %)",
    "answer": 50,
    "unit": "%",
    "hint": "หา \\(I.M.A. = \\frac{2\\pi R}{p}\\) และ \\(M.A. = \\frac{W}{E}\\) แล้วคำนวณ \\(\\eta = \\frac{M.A.}{I.M.A.} \\times 100\\%\\)",
    "explanation": "1. \\(I.M.A. = \\frac{2 \\times \\frac{22}{7} \\times 35}{0.5} = \\frac{220}{0.5} = 440\\).<br>2. \\(M.A. = \\frac{11000}{50} = 220\\).<br>3. ประสิทธิภาพ \\(\\eta = \\frac{220}{440} \\times 100\\% = 50\\%\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 58,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูมีแขนหมุนยาว \\(25\\text{ cm}\\) ระยะเกลียว \\(0.5\\text{ cm}\\) และมีประสิทธิภาพ \\(40\\%\\) หากออกแรงหมุนที่ปลายแขน \\(50\\text{ N}\\) จะยกน้ำหนักได้มากที่สุดกี่นิวตัน (กำหนด \\(\\pi = 3.14\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 6280,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{2\\pi R}{p}\\) แล้วคำนวณ \\(M.A. = 0.40 \\times I.M.A.\\) จากนั้นหา \\(W = M.A. \\times E\\)",
    "explanation": "1. \\(I.M.A. = \\frac{2(3.14)(25)}{0.5} = \\frac{157}{0.5} = 314\\).<br>2. \\(M.A. = 0.40 \\times 314 = 125.6\\).<br>3. น้ำหนักที่ยกได้ \\(W = (125.6)(50) = 6{,}280\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 59,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูมีแขนหมุนยาว \\(21\\text{ cm}\\) ระยะเกลียว \\(0.6\\text{ cm}\\) และมีประสิทธิภาพ \\(50\\%\\) หากต้องการยกวัตถุหนัก \\(6{,}600\\text{ N}\\) ต้องออกแรงหมุนที่ปลายแขนกี่นิวตัน (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย N)",
    "answer": 60,
    "unit": "N",
    "hint": "หา \\(I.M.A. = \\frac{2\\pi R}{p} = 220\\) แล้วหา \\(M.A. = 0.50 \\times 220\\) เพื่อคำนวณ \\(E = \\frac{W}{M.A.}\\)",
    "explanation": "1. \\(I.M.A. = \\frac{2 \\times \\frac{22}{7} \\times 21}{0.6} = 220\\).<br>2. \\(M.A. = 0.50 \\times 220 = 110\\).<br>3. แรงหมุน \\(E = \\frac{6600}{110} = 60\\text{ N}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  },
  {
    "number": 60,
    "type": "fill-in-number",
    "remedialTopic": "สกรู (Screw)",
    "question": "แม่แรงสกรูมีแขนหมุนยาว \\(28\\text{ cm}\\) ระยะเกลียว \\(0.4\\text{ cm}\\) และมีประสิทธิภาพ \\(50\\%\\) เมื่อออกแรงหมุนที่ปลายแขน \\(40\\text{ N}\\) ครบ \\(5\\) รอบ จะได้งานที่ใช้ยกวัตถุออกมากี่จูล (กำหนด \\(\\pi = \\frac{22}{7}\\)) (ตอบเป็นจำนวนเต็ม ในหน่วย J)",
    "answer": 176,
    "unit": "J",
    "hint": "หาระยะทางที่แรงหมุนเคลื่อนที่ใน 5 รอบ \\(s_E = 5(2\\pi R)\\) (เปลี่ยนเป็นเมตร) แล้วคำนวณ \\(W_{\\text{out}} = 0.50 \\times E s_E\\)",
    "explanation": "1. ระยะทางที่แรงหมุนเคลื่อนที่: \\(s_E = 5 \\times 2 \\times \\frac{22}{7} \\times 0.28 = 5 \\times 1.76 = 8.8\\text{ m}\\).<br>2. งานที่ให้: \\(W_{\\text{in}} = (40)(8.8) = 352\\text{ J}\\).<br>3. งานที่ได้: \\(W_{\\text{out}} = 0.50 \\times 352 = 176\\text{ J}\\).",
    "subCategory": {
      "main": MAIN_CATEGORY,
      "specific": SPECIFIC_TOPIC
    }
  }
];
