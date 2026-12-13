/* Deneme takvimi: sınav türleri ve sınıflar (panel ve site aynı tanımları kullanır) */
export const EXAM_TYPES = {
  TYT: { label: "TYT", long: "Temel Yeterlilik Testi", grades: ["12", "mezun"], duration: 165, color: "#2F5BFF", tint: "#E8EDFF" },
  AYT: { label: "AYT", long: "Alan Yeterlilik Testleri", grades: ["12", "mezun"], duration: 180, color: "#5B3BB0", tint: "#EFEAFB" },
  YDT: { label: "YDT", long: "Yabancı Dil Testi", grades: ["12", "mezun"], duration: 120, color: "#0E7C86", tint: "#E3F4F5" },
  LGS: { label: "LGS", long: "Liselere Geçiş Sınavı", grades: ["8"], duration: 155, color: "#C2410C", tint: "#FDEEE5" },
  KPSS: { label: "KPSS", long: "Kamu Personeli Seçme Sınavı", grades: ["mezun"], duration: 130, color: "#0E8A5F", tint: "#E5F5EE" },
  ARA: { label: "Ara sınıf", long: "Ara sınıf denemesi", grades: ["9", "10", "11"], duration: 120, color: "#A16207", tint: "#FFF6CC" },
} as const;
export type ExamType = keyof typeof EXAM_TYPES;
export const EXAM_TYPE_KEYS = Object.keys(EXAM_TYPES) as ExamType[];

export const GRADES = ["4", "5", "6", "7", "8", "9", "10", "11", "12", "mezun"] as const;
export const gradeLabel = (g: string) => (g === "mezun" ? "Mezun" : `${g}. sınıf`);
export const gradeShort = (g: string) => (g === "mezun" ? "Mezun" : `${g}.`);

/** "4., 5., 6., 7. sınıf" ya da "12. sınıf ve mezun" gibi okunur metin */
export function gradesText(gs: readonly string[]) {
  if (!gs.length) return "Tüm sınıflar";
  const nums = gs.filter((g) => g !== "mezun").map(Number).sort((a, b) => a - b);
  const mez = gs.includes("mezun");
  let s = "";
  if (nums.length) {
    const runs: string[] = []; let a = nums[0], b = nums[0];
    for (const n of nums.slice(1).concat(NaN)) { if (n === b + 1) b = n; else { runs.push(a === b ? `${a}.` : b === a + 1 ? `${a}., ${b}.` : `${a}–${b}.`); a = b = n; } }
    s = `${runs.join(", ")} sınıf`;
  }
  return mez ? (s ? `${s} ve mezun` : "Mezun") : s;
}

export const HALLS = { meydan: "Meydan", odak: "Odak Salonu", ikisi: "Odak + Meydan" } as const;
export const endTime = (start: string, mins: number) => { const [h, m] = start.split(":").map(Number); const t = h * 60 + m + mins; return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
export const examTitle = (e: { title: string | null; exam_type: string; publisher?: string | null }) =>
  e.title || `${e.publisher ? `${e.publisher} ` : ""}${EXAM_TYPES[e.exam_type as ExamType]?.label ?? e.exam_type} denemesi`;
