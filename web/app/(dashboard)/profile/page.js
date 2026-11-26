import Link from "next/link";
import CvUploadForm from "@/components/CvUploadForm";
import { requireProfile } from "@/lib/data";
import { resolveNotice } from "@/lib/domain/notices.mjs";
import { userSkillNames } from "@/lib/domain/relevance.mjs";
import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  EXPERIENCE_KINDS,
  SCOPE_LABELS,
  SKILL_LEVELS,
  WORK_SYSTEM_LABELS,
} from "@/lib/constants.mjs";

export const metadata = { title: "Profil" };

const join = (values, labels) => (values?.length ? values.map((v) => labels?.[v] || v).join(", ") : "-");

function Row({ label, children }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}

function Section({ title, children }) {
  return (
    <section className="border-t border-line py-5">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  );
}

export default async function ProfilePage({ searchParams }) {
  const { saved, notice } = await searchParams;
  const noticeMessage = resolveNotice(notice);
  const { session, profile: p } = await requireProfile("/profile");
  const manualSkills = new Set(userSkillNames({ skills: p.skills }));
  const cvSkills = userSkillNames(p).filter((skill) => !manualSkills.has(skill));

  return (
    <>
      <div className="max-w-3xl">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{p.full_name}</h1>
            <p className="text-sm text-muted">{session.user.email}</p>
          </div>
          <Link
            href="/profile/edit"
            className="inline-flex h-10 items-center rounded-inner border border-line-strong px-4 text-sm font-medium hover:border-accent hover:text-accent"
          >
            Edit profil
          </Link>
        </div>
        {saved && <p className="mb-2 text-sm text-ok">Profil diperbarui. Rekomendasi ikut menyesuaikan.</p>}
        {noticeMessage && <p className="mb-2 text-sm text-warn">{noticeMessage}</p>}

        <Section title="Akademik">
          <dl className="grid gap-1.5 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
            <Row label="Universitas">{p.university || "-"}</Row>
            <Row label="Fakultas">{p.faculty || "-"}</Row>
            <Row label="Program studi">{p.major}</Row>
            <Row label="Jenjang">{p.level}</Row>
            <Row label="Semester">{p.semester ?? "-"}</Row>
            <Row label="Tahun masuk">{p.entry_year ?? "-"}</Row>
          </dl>
        </Section>

        <Section title="Minat & tujuan">
          <dl className="grid gap-1.5 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
            <Row label="Bidang">{join(p.interests, DOMAIN_LABELS)}</Row>
            <Row label="Tujuan">{join(p.goals)}</Row>
            <Row label="Kategori">{join(p.preferred_categories, CATEGORY_LABELS)}</Row>
          </dl>
        </Section>

        <Section title="Keahlian & pengalaman">
          {p.skills?.length > 0 && (
            <p className="mb-2 text-sm">
              {p.skills.map((skill) => typeof skill === "string" ? skill : `${skill.name} (${SKILL_LEVELS[skill.level] || skill.level})`).join(", ")}
            </p>
          )}
          {cvSkills.length > 0 && (
            <p className="mb-2 text-sm">
              <span className="text-muted">Dari CV</span> · {join(cvSkills)}{" "}
              <Link href="/profile/edit#keahlian-cv" className="text-accent hover:underline">
                Edit keahlian CV
              </Link>
            </p>
          )}
          {!manualSkills.size && !cvSkills.length && <p className="mb-2 text-sm text-muted">Belum ada keahlian.</p>}
          {p.experiences?.length > 0 && (
            <ul className="divide-y divide-line border-y border-line text-sm">
              {p.experiences.map((e, i) => (
                <li key={`${e.title}-${i}`} className="py-2">
                  <span className="font-medium">{e.title}</span>{" "}
                  <span className="text-xs text-muted">· {EXPERIENCE_KINDS[e.kind] || e.kind}</span>
                  {e.description && <p className="text-muted">{e.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Preferensi">
          <dl className="grid gap-1.5 text-sm sm:grid-cols-[10rem_minmax(0,1fr)]">
            <Row label="Lokasi">{join(p.pref_locations)}</Row>
            <Row label="Pelaksanaan">{join(p.pref_work_systems, WORK_SYSTEM_LABELS)}</Row>
            <Row label="Kompensasi">{join(p.pref_compensation, COMPENSATION_LABELS)}</Row>
            <Row label="Cakupan">{join(p.pref_scope, SCOPE_LABELS)}</Row>
          </dl>
        </Section>

        <Section title="CV">
          {p.cv_path ? (
            <div className="mb-4 text-sm">
              <a
                href="/profile/cv"
                target="_blank"
                rel="noopener noreferrer"
                className="mb-2 inline-flex font-semibold text-accent hover:underline"
              >
                Lihat CV (PDF)
              </a>
              {p.cv_summary && <p className="text-muted">{p.cv_summary}</p>}
            </div>
          ) : (
            <p className="mb-4 text-sm text-muted">Belum ada CV. Unggah agar keahlian dan pengalaman ikut dihitung.</p>
          )}
          <CvUploadForm hasCv={Boolean(p.cv_path)} />
        </Section>
      </div>
    </>
  );
}
