"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Shell from "../../../components/Shell";
import { useSession } from "../../../components/AuthGate";
import { useStore } from "../../../components/useStore";
import {
  HOMEWORK_OPTIONS,
  PARTICIPATION_OPTIONS,
  PLAN_OPTIONS,
  UNDERSTANDING_OPTIONS,
  attendanceTotals,
  emptyFacilitatorReport,
} from "../../../lib/facilitator";
import { toISO } from "../../../lib/model";

export default function FacilitatorFormScreen() {
  const params = useParams();
  const id = String(params.id || "");
  const router = useRouter();
  const { user } = useSession();
  const { state, storage } = useStore();
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const admin = user?.role === "admin";
  const personRef = useRef(user?.name || "");
  personRef.current = user?.name || "";
  const totals = report ? attendanceTotals(report) : { present: null, absent: null };
  const groupNames = (state?.groups || []).map((group) => group.name).filter(Boolean);

  useEffect(() => {
    if (id === "new") {
      const today = toISO(new Date());
      const person = personRef.current;
      setReport({
        ...emptyFacilitatorReport(),
        reportDate: today,
        preparedDate: today,
        facilitatorName: person,
        facilitatorSignName: person,
      });
      setFeedback(null);
      return;
    }
    let ignore = false;
    setReport((current) => (current?.id === id ? current : null));
    (async () => {
      try {
        const response = await fetch(`/api/facilitator/${id}`, { cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "ቅጹ አልተነበበም።");
        if (!ignore) setReport(data.report);
      } catch (caught) {
        if (!ignore) setFeedback({ type: "error", text: caught.message });
      }
    })();
    return () => {
      ignore = true;
    };
    // The signed-in name is only a starting value for a new form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function setField(key, value) {
    setReport((current) => (current ? { ...current, [key]: value } : current));
  }

  function setRow(key, index, field, value) {
    setReport((current) => {
      if (!current) return current;
      return {
        ...current,
        [key]: current[key].map((row, rowIndex) => (rowIndex === index ? { ...row, [field]: value } : row)),
      };
    });
  }

  async function save(event) {
    event.preventDefault();
    if (!report) return;
    setBusy(true);
    setFeedback(null);
    try {
      const creating = id === "new";
      const response = await fetch(creating ? "/api/facilitator" : `/api/facilitator/${id}`, {
        method: creating ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(report),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "ቅጹ አልተቀመጠም።");
      setReport(data.report);
      setFeedback({ type: "ok", text: "ቅጹ ተቀምጧል።" });
      if (creating) router.replace(`/facilitator/${data.report.id}`);
    } catch (caught) {
      setFeedback({ type: "error", text: caught.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (id === "new") return;
    if (!window.confirm("ይህ ቅጽ ይውጣ?")) return;
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/facilitator/${id}`, { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "ቅጹ አልተወገደም።");
      router.replace("/facilitator");
    } catch (caught) {
      setFeedback({ type: "error", text: caught.message });
      setBusy(false);
    }
  }

  return (
    <Shell storage={storage}>
      <p className="back-row">
        <Link href="/facilitator">← ወደ ቅጾች</Link>
      </p>
      <section className="hero">
        <p className="eyebrow">የሰንበት ትምህርት</p>
        <h1>የክፍል ፋሲሊቴተር ሳምንታዊ ሪፖርት ቅጽ</h1>
        <p>
          ዓላማ፦ የእያንዳንዱን ክፍል የትምህርት ሂደት፣ የተማሪዎችን መገኘትና ተሳትፎ፣ የተከሰቱ ችግሮችንና የተወሰዱ መፍትሔዎችን ለመከታተል።
        </p>
      </section>

      {!report ? (
        <p className={feedback?.type === "error" ? "feedback error" : "loading"}>
          {feedback?.text || "እየተጫነ ነው…"}
        </p>
      ) : (
        <form onSubmit={save}>
          <section className="form-section">
            <h2>1. አጠቃላይ መረጃ</h2>
            <label className="field">
              <span>የክፍሉ ስም</span>
              <input
                value={report.className}
                maxLength={80}
                required
                list="class-names"
                onChange={(event) => setField("className", event.target.value)}
              />
              <datalist id="class-names">
                {groupNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </label>
            <label className="field">
              <span>የሪፖርት ቀን</span>
              <input
                type="date"
                value={report.reportDate}
                required
                onChange={(event) => setField("reportDate", event.target.value)}
              />
            </label>
            <label className="field">
              <span>የፋሲሊቴተሩ ስም</span>
              <input
                value={report.facilitatorName}
                maxLength={80}
                required
                onChange={(event) => setField("facilitatorName", event.target.value)}
              />
            </label>
            <label className="field">
              <span>የመምህሩ/የመምህራኑ ስም</span>
              <input
                value={report.teacherName}
                maxLength={80}
                onChange={(event) => setField("teacherName", event.target.value)}
              />
            </label>
            <div className="count-grid">
              <label className="field">
                <span>የትምህርቱ መጀመሪያ ሰዓት</span>
                <input
                  type="time"
                  value={report.startTime}
                  onChange={(event) => setField("startTime", event.target.value)}
                />
              </label>
              <label className="field">
                <span>የትምህርቱ መጨረሻ ሰዓት</span>
                <input type="time" value={report.endTime} onChange={(event) => setField("endTime", event.target.value)} />
              </label>
            </div>
            <label className="field">
              <span>በዕቅድ የተያዘው የትምህርት ጊዜ</span>
              <input
                value={report.plannedDuration}
                maxLength={40}
                onChange={(event) => setField("plannedDuration", event.target.value)}
              />
            </label>
            <ChoiceField
              legend="ትምህርቱ በዕቅዱ መሠረት ተካሂዷል?"
              name="followedPlan"
              value={report.followedPlan}
              options={PLAN_OPTIONS}
              onChange={(value) => setField("followedPlan", value)}
            />
          </section>

          <section className="form-section">
            <h2>2. የተማሪዎች መገኘት</h2>
            <div className="count-grid">
              <CountField
                label="በክፍሉ የተመዘገቡ ጠቅላላ ተማሪዎች"
                value={report.registeredTotal}
                onChange={(value) => setField("registeredTotal", value)}
              />
              <CountField
                label="የተገኙ ወንድ ተማሪዎች"
                value={report.presentMale}
                onChange={(value) => setField("presentMale", value)}
              />
              <CountField
                label="የተገኙ ሴት ተማሪዎች"
                value={report.presentFemale}
                onChange={(value) => setField("presentFemale", value)}
              />
            </div>
            <div className="computed-box">
              <p>የተገኙ ጠቅላላ ተማሪዎች፦ {totals.present === null ? "—" : totals.present}</p>
              <p>ያልተገኙ ጠቅላላ ተማሪዎች፦ {totals.absent === null ? "—" : totals.absent}</p>
            </div>
            <label className="field">
              <span>የመገኘት ሁኔታ ላይ የታየ ማስታወሻ</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.attendanceNote}
                onChange={(event) => setField("attendanceNote", event.target.value)}
              />
            </label>
          </section>

          <section className="form-section">
            <h2>3. የትምህርቱ ዝርዝር</h2>
            {report.lessons.map((lesson, index) => (
              <fieldset key={index} className="stack-row">
                <legend>ተ.ቁ. {index + 1}</legend>
                <label className="field">
                  <span>የትምህርቱ ርዕስ</span>
                  <input
                    value={lesson.title}
                    maxLength={120}
                    onChange={(event) => setRow("lessons", index, "title", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>የትምህርቱ ዋና ይዘት</span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={lesson.content}
                    onChange={(event) => setRow("lessons", index, "content", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>የተሰጠ የቤት ሥራ/ምደባ</span>
                  <input
                    value={lesson.homework}
                    maxLength={200}
                    onChange={(event) => setRow("lessons", index, "homework", event.target.value)}
                  />
                </label>
              </fieldset>
            ))}
            <label className="field">
              <span>ዛሬ በክፍሉ የተማረው ዋና ትምህርት</span>
              <textarea
                rows={2}
                maxLength={300}
                value={report.mainLesson}
                onChange={(event) => setField("mainLesson", event.target.value)}
              />
            </label>
            <ChoiceField
              legend="መምህሩ የተሰጠውን የቤት ሥራ ወይም ምደባ አብራርቷል?"
              name="homeworkExplained"
              value={report.homeworkExplained}
              options={HOMEWORK_OPTIONS}
              onChange={(value) => setField("homeworkExplained", value)}
            />
            <ChoiceField
              legend="የቀድሞው ሳምንት ምደባ ተከታትሏል?"
              name="previousAssignmentFollowed"
              value={report.previousAssignmentFollowed}
              options={PLAN_OPTIONS}
              onChange={(value) => setField("previousAssignmentFollowed", value)}
            />
          </section>

          <section className="form-section">
            <h2>4. የተማሪዎች ተሳትፎና የትምህርት ሂደት</h2>
            <ChoiceField
              legend="ተማሪዎች በትምህርቱ ላይ ያሳዩት ተሳትፎ እንዴት ነበር?"
              name="participation"
              value={report.participation}
              options={PARTICIPATION_OPTIONS}
              onChange={(value) => setField("participation", value)}
            />
            <ChoiceField
              legend="ተማሪዎች የትምህርቱን ይዘት የመረዳት ሁኔታ እንዴት ነበር?"
              name="understanding"
              value={report.understanding}
              options={UNDERSTANDING_OPTIONS}
              onChange={(value) => setField("understanding", value)}
            />
            <label className="field">
              <span>ፋሲሊቴተሩ በማስተማርና በመማር ሂደት የሰጠው ድጋፍ</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.facilitatorSupport}
                onChange={(event) => setField("facilitatorSupport", event.target.value)}
              />
            </label>
            <label className="field">
              <span>ተጨማሪ ክትትል ወይም ድጋፍ የሚያስፈልጋቸው ጉዳዮች</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.extraSupport}
                onChange={(event) => setField("extraSupport", event.target.value)}
              />
            </label>
          </section>

          <section className="form-section">
            <h2>5. ያጋጠሙ ችግሮችና መፍትሔዎች</h2>
            <p className="hint">
              ለምሳሌ፦ የመምህር መዘግየት፣ የትምህርት መሣሪያ እጥረት፣ የተማሪዎች ዝቅተኛ ተሳትፎ፣ የክፍል አደረጃጀት ችግር ወይም የጊዜ አጠቃቀም ችግር።
            </p>
            {report.problems.map((problem, index) => (
              <fieldset key={index} className="stack-row">
                <legend>ተ.ቁ. {index + 1}</legend>
                <label className="field">
                  <span>ያጋጠመው ችግር</span>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={problem.problem}
                    onChange={(event) => setRow("problems", index, "problem", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>በችግሩ ላይ የተወሰደ እርምጃ/መፍትሔ</span>
                  <textarea
                    rows={2}
                    maxLength={200}
                    value={problem.action}
                    onChange={(event) => setRow("problems", index, "action", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>ተጨማሪ እርዳታ ያስፈልጋል?</span>
                  <input
                    value={problem.help}
                    maxLength={120}
                    onChange={(event) => setRow("problems", index, "help", event.target.value)}
                  />
                </label>
              </fieldset>
            ))}
          </section>

          <section className="form-section">
            <h2>6. የሚቀጥለው ሳምንት የሥራ ዕቅድ</h2>
            {report.plans.map((plan, index) => (
              <fieldset key={index} className="stack-row">
                <legend>ተ.ቁ. {index + 1}</legend>
                <label className="field">
                  <span>የሚከናወነው ሥራ</span>
                  <input
                    value={plan.task}
                    maxLength={200}
                    onChange={(event) => setRow("plans", index, "task", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>የሚወስደው ኃላፊ</span>
                  <input
                    value={plan.owner}
                    maxLength={80}
                    onChange={(event) => setRow("plans", index, "owner", event.target.value)}
                  />
                </label>
                <label className="field">
                  <span>የሚያስፈልገው ድጋፍ</span>
                  <input
                    value={plan.support}
                    maxLength={200}
                    onChange={(event) => setRow("plans", index, "support", event.target.value)}
                  />
                </label>
              </fieldset>
            ))}
            <label className="field">
              <span>በሚቀጥለው ሳምንት የሚማረው ትምህርት</span>
              <textarea
                rows={2}
                maxLength={300}
                value={report.nextLesson}
                onChange={(event) => setField("nextLesson", event.target.value)}
              />
            </label>
            <label className="field">
              <span>የሚከታተሉ የተማሪዎች ጉዳዮች</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.studentsToFollow}
                onChange={(event) => setField("studentsToFollow", event.target.value)}
              />
            </label>
            <label className="field">
              <span>የሚያስፈልጉ የትምህርት መሣሪያዎች ወይም ሌሎች ድጋፎች</span>
              <textarea
                rows={2}
                maxLength={300}
                value={report.materialsNeeded}
                onChange={(event) => setField("materialsNeeded", event.target.value)}
              />
            </label>
          </section>

          <section className="form-section">
            <h2>7. አጠቃላይ ግምገማና አስተያየት</h2>
            <label className="field">
              <span>በዚህ ሳምንት ጥሩ የነበሩ ነገሮች</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.wentWell}
                onChange={(event) => setField("wentWell", event.target.value)}
              />
            </label>
            <label className="field">
              <span>መሻሻል የሚያስፈልጋቸው ነገሮች</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.needsImprovement}
                onChange={(event) => setField("needsImprovement", event.target.value)}
              />
            </label>
            <label className="field">
              <span>ለአጠቃላይ ኃላፊው የሚቀርብ ጥያቄ ወይም አስተያየት</span>
              <textarea
                rows={3}
                maxLength={500}
                value={report.questionForLeader}
                onChange={(event) => setField("questionForLeader", event.target.value)}
              />
            </label>
          </section>

          <section className="form-section">
            <h2>8. የሪፖርት ማረጋገጫ</h2>
            <label className="field">
              <span>የፋሲሊቴተሩ ስም / ፊርማ</span>
              <input
                value={report.facilitatorSignName}
                maxLength={80}
                onChange={(event) => setField("facilitatorSignName", event.target.value)}
              />
            </label>
            <label className="field">
              <span>ሪፖርቱ የተዘጋጀበት ቀን</span>
              <input
                type="date"
                value={report.preparedDate}
                onChange={(event) => setField("preparedDate", event.target.value)}
              />
            </label>
            {admin ? (
              <label className="field">
                <span>የክፍል ኃላፊ አስተያየት</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={report.leaderComment}
                  onChange={(event) => setField("leaderComment", event.target.value)}
                />
              </label>
            ) : (
              <div className="readonly-note">
                <p className="eyebrow">የክፍል ኃላፊ አስተያየት</p>
                <p>{report.leaderComment || "ገና አልተሞላም።"}</p>
              </div>
            )}
            <p className="hint">
              የማቅረቢያ ጊዜ፦ ፋሲሊቴተሩ ሪፖርቱን በየሳምንቱ ከትምህርቱ በኋላ በተወሰነው ጊዜ ለአጠቃላይ ኃላፊው ያቀርባል።
            </p>
            <p className="hint">
              ማሳሰቢያ፦ ሪፖርቱ በትክክለኛ መረጃ መሞላት አለበት። የተማሪዎች የግል መረጃና ልዩ ድጋፍ የሚፈልጉበት ሁኔታ በሚስጥር መጠበቅ አለበት።
            </p>
          </section>

          {feedback ? <p className={`feedback ${feedback.type}`}>{feedback.text}</p> : null}
          <div className="actions">
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "እየተቀመጠ ነው…" : "ቅጹን አስቀምጥ"}
            </button>
            {id === "new" ? null : (
              <button type="button" className="ghost" disabled={busy} onClick={remove}>
                አስወግድ
              </button>
            )}
          </div>
        </form>
      )}
    </Shell>
  );
}

function ChoiceField({ legend, name, value, options, onChange }) {
  return (
    <fieldset className="choice-field">
      <legend>{legend}</legend>
      <div className="choice-row">
        {options.map((option) => (
          <label key={option.value} className={value === option.value ? "choice on" : "choice"}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CountField({ label, value, onChange }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        inputMode="numeric"
        value={value}
        maxLength={3}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 3))}
      />
    </label>
  );
}
