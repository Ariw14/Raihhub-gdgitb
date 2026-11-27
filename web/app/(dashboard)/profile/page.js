import Link from "next/link";
import CvUploadForm from "@/components/CvUploadForm";
import ProfileCompletion from "@/components/ProfileCompletion";
import { requireProfile } from "@/lib/data";
import { resolveNotice } from "@/lib/domain/notices.mjs";
import { userSkillNames } from "@/lib/domain/relevance.mjs";
import {
  CATEGORY_LABELS,
  COMPENSATION_LABELS,
  DOMAIN_LABELS,
  EXPERIENCE_KINDS,
  SKILL_LEVELS,
  workSystemLabelsForCategories,
  workSystemsForCategories,
} from "@/lib/constants.mjs";

export const metadata = { title: "Profil" };

const EMPTY = <span className="text-muted">Belum diisi</span>;
const join = (values, labels) => (values?.length ? values.map((v) => labels?.[v] || v).join(", ") : EMPTY);

function Row({ label, children }) {
  return (
    <div className="grid gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-6">
      <dt className="text-xs font-medium text-muted sm:text-sm sm:font-normal">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-medium text-ink sm:font-normal">{children}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="rounded-outer border border-line bg-raised p-4 sm:p-5">
      <h2 className="mb-3 text-heading font-semibold">{title}</h2>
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
      <div className="grid gap-4">
        <div className="flex items-start justify-between gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-title font-semibold">{p.full_name}</h1>
            <p className="truncate text-sm text-muted">{session.user.email}</p>
          </div>
          <Link href="/profile/edit" className="btn btn-secondary shrink-0 px-3 sm:px-4">
            Edit profil
          </Link>
        </div>
        {saved && (
          <p className="rounded-inner bg-ok-soft px-3 py-2 text-sm text-ok">
            {noticeMessage ? "Profil tersimpan." : "Profil dan rekomendasi sudah diperbarui."}
          </p>
        )}
        {noticeMessage && <p className="rounded-inner bg-warn-soft px-3 py-2 text-sm text-warn">{noticeMessage}</p>}

        <div className="lg:hidden">
          <ProfileCompletion profile={p} variant="card" />
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8">
          <div className="grid gap-4">
            <Section title="Akademik">
              <dl className="divide-y divide-line">
                <Row label="Universitas">{p.university || EMPTY}</Row>
                <Row label="Fakultas">{p.faculty || EMPTY}</Row>
                <Row label="Program studi">{p.major}</Row>
                <Row label="Jenjang">{p.level}</Row>
                <Row label="Semester">{p.semester ?? EMPTY}</Row>
                <Row label="Tahun masuk">{p.entry_year ?? EMPTY}</Row>
              </dl>
            </Section>

            <Section title="Minat & tujuan">
              <dl className="divide-y divide-line">
                <Row label="Bidang">{join(p.interests, DOMAIN_LABELS)}</Row>
                <Row label="Tujuan">{join(p.goals)}</Row>
                <Row label="Kategori">{join(p.preferred_categories, CATEGORY_LABELS)}</Row>
              </dl>
            </Section>

            <Section title="Keahlian & pengalaman">
              {p.skills?.length > 0 && (
                <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Keahlian profil">
                  {p.skills.map((skill, idx) => {
                    const text =
                      typeof skill === "string" ? skill : `${skill.name} (${SKILL_LEVELS[skill.level] || skill.level})`;
                    return (
                      <li
                        key={`${text}-${idx}`}
                        className="rounded-inner bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                      >
                        {text}
                      </li>
                    );
                  })}
                </ul>
              )}
              {cvSkills.length > 0 && (
                <div className="mb-3">
                  <p className="mb-1.5 text-xs font-medium text-muted">Dari CV</p>
                  <ul className="flex flex-wrap gap-1.5" aria-label="Keahlian dari CV">
                    {cvSkills.map((skill) => (
                      <li key={skill} className="rounded-inner bg-surface px-2.5 py-1 text-xs font-medium text-ink">
                        {skill}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {!manualSkills.size && !cvSkills.length && <p className="mb-2 text-sm text-muted">Belum ada keahlian.</p>}
              {p.experiences?.length > 0 && (
                <ul className="divide-y divide-line border-y border-line text-sm">
                  {p.experiences.map((e, i) => (
                    <li key={`${e.title}-${i}`} className="py-2.5">
                      <span className="font-medium">{e.title}</span>{" "}
                      <span className="text-xs text-muted">· {EXPERIENCE_KINDS[e.kind] || e.kind}</span>
                      {e.description && <p className="mt-0.5 text-muted">{e.description}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Preferensi">
              <dl className="divide-y divide-line">
                <Row label="Lokasi">{join(p.pref_locations)}</Row>
                <Row label="Pelaksanaan">
                  {workSystemsForCategories(p.preferred_categories).length > 0 ? (
                    join(p.pref_work_systems, workSystemLabelsForCategories(p.preferred_categories))
                  ) : (
                    <span className="text-muted">Tidak berlaku untuk Beasiswa</span>
                  )}
                </Row>
                <Row label="Kompensasi">{join(p.pref_compensation, COMPENSATION_LABELS)}</Row>
              </dl>
            </Section>
          </div>

          <aside aria-label="Kelengkapan dan CV" className="grid gap-4 lg:sticky lg:top-20">
            <div className="hidden lg:block">
              <ProfileCompletion profile={p} variant="full" />
            </div>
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
                <p className="mb-4 text-sm text-muted">
                  Belum ada CV. Unggah agar keahlian dan pengalaman ikut dihitung.
                </p>
              )}
              <CvUploadForm cvPath={p.cv_path} />
            </Section>
          </aside>
        </div>
      </div>
    </>
  );
}
