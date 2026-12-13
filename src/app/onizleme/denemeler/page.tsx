import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { PageHeader } from "@/components/ui";
import { ExamsBoard, type Exam, type Publisher } from "@/app/(panel)/denemeler/board";

export default async function OnizlemeDenemeler() {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  async function clock() { "use server"; }
  const d = (n: number) => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
  const pubs: Publisher[] = [
    { id: "p1", name: "Bilgi Sarmal", logo_url: null, website: null, active: true, exams: 3 },
    { id: "p2", name: "Limit Yayınları", logo_url: null, website: null, active: true, exams: 2 },
    { id: "p3", name: "3D Yayınları", logo_url: null, website: null, active: true, exams: 2 },
    { id: "p4", name: "Hız Yayınları", logo_url: null, website: null, active: true, exams: 1 },
  ];
  const E = (o: Partial<Exam> & { id: string; exam_type: Exam["exam_type"]; exam_date: string }): Exam => ({ publisher_id: "p1", title: null, grades: ["12", "mezun"], start_time: "10:15:00", duration_min: 165, hall: "meydan", fee: 150, capacity: 40, registration_open: true, published: true, status: "planned", note: null, registered: 12, ...o });
  const exams = [
    E({ id: "e1", exam_type: "TYT", exam_date: d(1), registered: 31 }),
    E({ id: "e2", exam_type: "LGS", exam_date: d(0), publisher_id: "p2", grades: ["8"], start_time: "09:30:00", duration_min: 155, registered: 22, capacity: 30 }),
    E({ id: "e3", exam_type: "AYT", exam_date: d(8), publisher_id: "p3", duration_min: 180, registered: 9 }),
    E({ id: "e4", exam_type: "ARA", exam_date: d(7), publisher_id: "p4", grades: ["9", "10", "11"], start_time: "13:30:00", duration_min: 120, fee: null, capacity: null, registered: 6 }),
    E({ id: "e5", exam_type: "ARA", exam_date: d(14), publisher_id: "p2", grades: ["4", "5", "6", "7"], start_time: "10:00:00", duration_min: 100, fee: 100, title: "Ortaokul Kazanım Denemesi", registered: 3 }),
    E({ id: "e6", exam_type: "KPSS", exam_date: d(15), publisher_id: "p3", grades: ["mezun"], duration_min: 130, published: false, registered: 0 }),
    E({ id: "e7", exam_type: "TYT", exam_date: d(15), publisher_id: null, title: "Pusula Türkiye Geneli TYT", registered: 18 }),
    E({ id: "e8", exam_type: "TYT", exam_date: d(-6), registered: 35, status: "done" }),
  ].sort((a, b) => a.exam_date.localeCompare(b.exam_date));
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      <PageHeader title="Deneme takvimi" sub="TYT, AYT, LGS, KPSS ve ara sınıf denemeleri; sitede /deneme-takvimi sayfasında yayınlanır" />
      <ExamsBoard exams={exams} publishers={pubs} today={d(0)} canEdit />
    </Shell>
  );
}
