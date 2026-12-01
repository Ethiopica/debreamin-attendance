import { cleanText, isISODate } from "./model";

export const PLAN_OPTIONS = [
  { value: "yes", label: "አዎ" },
  { value: "no", label: "አይ" },
  { value: "partial", label: "በከፊል" },
];

export const HOMEWORK_OPTIONS = [
  { value: "yes", label: "አዎ" },
  { value: "no", label: "አይ" },
  { value: "none", label: "አልተሰጠም" },
];

export const PARTICIPATION_OPTIONS = [
  { value: "excellent", label: "በጣም ጥሩ" },
  { value: "good", label: "ጥሩ" },
  { value: "average", label: "መካከለኛ" },
  { value: "low", label: "ዝቅተኛ" },
];

export const UNDERSTANDING_OPTIONS = [
  { value: "excellent", label: "በጣም ጥሩ" },
  { value: "good", label: "ጥሩ" },
  { value: "average", label: "መካከለኛ" },
  { value: "support", label: "ተጨማሪ ድጋፍ ያስፈልጋል" },
];

const PLAN = new Set(PLAN_OPTIONS.map((item) => item.value));
const HOMEWORK = new Set(HOMEWORK_OPTIONS.map((item) => item.value));
const PARTICIPATION = new Set(PARTICIPATION_OPTIONS.map((item) => item.value));
const UNDERSTANDING = new Set(UNDERSTANDING_OPTIONS.map((item) => item.value));

function blankLesson() {
  return { title: "", content: "", homework: "" };
}

function blankProblem() {
  return { problem: "", action: "", help: "" };
}

function blankPlan() {
  return { task: "", owner: "", support: "" };
}

export function emptyFacilitatorReport() {
  return {
    className: "",
    reportDate: "",
    facilitatorName: "",
    teacherName: "",
    startTime: "",
    endTime: "",
    plannedDuration: "",
    followedPlan: "",
    registeredTotal: "",
    presentMale: "",
    presentFemale: "",
    attendanceNote: "",
    lessons: [blankLesson(), blankLesson(), blankLesson()],
    mainLesson: "",
    homeworkExplained: "",
    previousAssignmentFollowed: "",
    participation: "",
    understanding: "",
    facilitatorSupport: "",
    extraSupport: "",
    problems: [blankProblem(), blankProblem(), blankProblem()],
    plans: [blankPlan(), blankPlan(), blankPlan()],
    nextLesson: "",
    studentsToFollow: "",
    materialsNeeded: "",
    wentWell: "",
    needsImprovement: "",
    questionForLeader: "",
    facilitatorSignName: "",
    preparedDate: "",
    leaderComment: "",
  };
}

function choice(value, allowed) {
  const text = cleanText(value, 20);
  return allowed.has(text) ? text : "";
}

function clock(value) {
  const text = cleanText(value, 8);
  const match = text.match(/^(\d{2}):(\d{2})/);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return `${match[1]}:${match[2]}`;
}

export function parseCount(value) {
  if (value === "" || value === null || value === undefined) return "";
  const text = String(value).trim();
  if (!/^\d{1,3}$/.test(text)) return null;
  const number = Number(text);
  if (number > 500) return null;
  return String(number);
}

function rows(value, size, map) {
  const source = Array.isArray(value) ? value : [];
  return Array.from({ length: size }, (_, index) => map(source[index] || {}));
}

export function facilitatorBody(value) {
  const registered = parseCount(value?.registeredTotal);
  const male = parseCount(value?.presentMale);
  const female = parseCount(value?.presentFemale);
  const prepared = cleanText(value?.preparedDate, 10);
  const reportDate = cleanText(value?.reportDate, 10);
  return {
    className: cleanText(value?.className, 80),
    reportDate: isISODate(reportDate) ? reportDate : "",
    facilitatorName: cleanText(value?.facilitatorName, 80),
    teacherName: cleanText(value?.teacherName, 80),
    startTime: clock(value?.startTime),
    endTime: clock(value?.endTime),
    plannedDuration: cleanText(value?.plannedDuration, 40),
    followedPlan: choice(value?.followedPlan, PLAN),
    registeredTotal: registered === null ? "" : registered,
    presentMale: male === null ? "" : male,
    presentFemale: female === null ? "" : female,
    attendanceNote: cleanText(value?.attendanceNote, 500),
    lessons: rows(value?.lessons, 3, (row) => ({
      title: cleanText(row?.title, 120),
      content: cleanText(row?.content, 300),
      homework: cleanText(row?.homework, 200),
    })),
    mainLesson: cleanText(value?.mainLesson, 300),
    homeworkExplained: choice(value?.homeworkExplained, HOMEWORK),
    previousAssignmentFollowed: choice(value?.previousAssignmentFollowed, PLAN),
    participation: choice(value?.participation, PARTICIPATION),
    understanding: choice(value?.understanding, UNDERSTANDING),
    facilitatorSupport: cleanText(value?.facilitatorSupport, 500),
    extraSupport: cleanText(value?.extraSupport, 500),
    problems: rows(value?.problems, 3, (row) => ({
      problem: cleanText(row?.problem, 200),
      action: cleanText(row?.action, 200),
      help: cleanText(row?.help, 120),
    })),
    plans: rows(value?.plans, 3, (row) => ({
      task: cleanText(row?.task, 200),
      owner: cleanText(row?.owner, 80),
      support: cleanText(row?.support, 200),
    })),
    nextLesson: cleanText(value?.nextLesson, 300),
    studentsToFollow: cleanText(value?.studentsToFollow, 500),
    materialsNeeded: cleanText(value?.materialsNeeded, 300),
    wentWell: cleanText(value?.wentWell, 500),
    needsImprovement: cleanText(value?.needsImprovement, 500),
    questionForLeader: cleanText(value?.questionForLeader, 500),
    facilitatorSignName: cleanText(value?.facilitatorSignName, 80),
    preparedDate: isISODate(prepared) ? prepared : "",
    leaderComment: cleanText(value?.leaderComment, 500),
  };
}

export function attendanceTotals(report) {
  const male = report.presentMale === "" ? null : Number(report.presentMale);
  const female = report.presentFemale === "" ? null : Number(report.presentFemale);
  const registered = report.registeredTotal === "" ? null : Number(report.registeredTotal);
  const present = male === null && female === null ? null : (male || 0) + (female || 0);
  const absent = present === null || registered === null ? null : Math.max(0, registered - present);
  return { present, absent };
}

export function validateFacilitatorBody(value) {
  if (!cleanText(value?.className, 80)) return "የክፍሉ ስም ያስፈልጋል።";
  if (!isISODate(cleanText(value?.reportDate, 10))) return "የሪፖርት ቀን ትክክል አይደለም።";
  if (!cleanText(value?.facilitatorName, 80)) return "የፋሲሊቴተሩ ስም ያስፈልጋል።";
  const prepared = cleanText(value?.preparedDate, 10);
  if (prepared && !isISODate(prepared)) return "ሪፖርቱ የተዘጋጀበት ቀን ትክክል አይደለም።";
  for (const key of ["startTime", "endTime"]) {
    const text = cleanText(value?.[key], 8);
    if (text && !clock(text)) return "ሰዓቱ ትክክል አይደለም።";
  }
  for (const key of ["registeredTotal", "presentMale", "presentFemale"]) {
    if (parseCount(value?.[key]) === null) return "የተማሪዎች ብዛት ከ 0 እስከ 500 ይሁን።";
  }
  const registered = parseCount(value?.registeredTotal);
  const male = parseCount(value?.presentMale);
  const female = parseCount(value?.presentFemale);
  if (registered !== "" && male !== "" && female !== "" && Number(male) + Number(female) > Number(registered)) {
    return "የተገኙ ተማሪዎች ከተመዘገቡት መብለጥ አይችሉም።";
  }
  if (cleanText(value?.followedPlan, 20) && !PLAN.has(cleanText(value.followedPlan, 20))) {
    return "የዕቅድ መልሱ ትክክል አይደለም።";
  }
  if (cleanText(value?.homeworkExplained, 20) && !HOMEWORK.has(cleanText(value.homeworkExplained, 20))) {
    return "የቤት ሥራ መልሱ ትክክል አይደለም።";
  }
  if (
    cleanText(value?.previousAssignmentFollowed, 20) &&
    !PLAN.has(cleanText(value.previousAssignmentFollowed, 20))
  ) {
    return "የቀድሞው ምደባ መልስ ትክክል አይደለም።";
  }
  if (cleanText(value?.participation, 20) && !PARTICIPATION.has(cleanText(value.participation, 20))) {
    return "የተሳትፎ መልሱ ትክክል አይደለም።";
  }
  if (cleanText(value?.understanding, 20) && !UNDERSTANDING.has(cleanText(value.understanding, 20))) {
    return "የመረዳት መልሱ ትክክል አይደለም።";
  }
  return "";
}

export function facilitatorRecord(value) {
  return {
    id: typeof value?.id === "string" ? value.id : "",
    ownerId: cleanText(value?.ownerId, 64),
    ownerName: cleanText(value?.ownerName, 80),
    ownerEmail: cleanText(value?.ownerEmail, 120),
    createdAt: cleanText(value?.createdAt, 40),
    updatedAt: cleanText(value?.updatedAt, 40),
    ...facilitatorBody(value),
  };
}
