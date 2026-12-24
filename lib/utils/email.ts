// Server-only: uses RESEND_API_KEY, so never import this from client code.
import { Resend } from "resend";

export type ContactNotification = {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
};

export type EnrolNotification = {
  name: string;
  email: string;
  phone: string;
  course: string;
  format: string;
  submittedAt: string;
  sheetUrl?: string;
};

function readConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = process.env.ENROL_ADMIN_EMAIL;
  return apiKey && from && to ? { apiKey, from, to } : null;
}

export const contactNotifyConfigured = () => readConfig() !== null;
export const enrolNotifyConfigured = () => readConfig() !== null;

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

function render(
  heading: string,
  rows: [label: string, value: string][],
  link?: { label: string; url: string },
) {
  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><th align="left" valign="top" style="padding:8px 16px 8px 0">${label}</th>` +
        `<td style="padding:8px 0;white-space:pre-wrap">${escapeHtml(value).replace(/\r\n|\r|\n/g, "<br>")}</td></tr>`,
    )
    .join("");
  const htmlLink = link
    ? `<p><a href="${escapeHtml(link.url)}">${link.label}</a></p>`
    : "";

  return {
    html: `<div style="font-family:Helvetica,Arial,sans-serif;color:#241b15"><h2>${heading}</h2><table cellpadding="0" cellspacing="0">${htmlRows}</table>${htmlLink}</div>`,
    text: [
      heading,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      ...(link ? ["", `${link.label}: ${link.url}`] : []),
    ].join("\n"),
  };
}

async function send(email: {
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}) {
  const config = readConfig();
  if (!config) throw new Error("Email is not configured");

  const { error } = await new Resend(config.apiKey).emails.send({
    from: config.from,
    to: config.to,
    ...email,
  });

  // Keep only the name, since the message may contain personal data.
  if (error) {
    const failure = new Error("Resend send failed");
    failure.name = error.name;
    throw failure;
  }
}

export async function sendContactNotification(params: ContactNotification) {
  await send({
    replyTo: params.email,
    subject: `Contact form: ${oneLine(params.subject)}`,
    ...render("New contact message", [
      ["Name", params.name],
      ["Email", params.email],
      ["Phone", params.phone],
      ["Subject", params.subject],
      ["Message", params.message],
    ]),
  });
}

export async function sendEnrolAdminNotification(params: EnrolNotification) {
  const submitted = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Nairobi",
  }).format(new Date(params.submittedAt));

  await send({
    replyTo: params.email,
    subject: `New enrolment: ${oneLine(params.name)} - ${oneLine(params.course)}`,
    ...render(
      "New enrolment submission",
      [
        ["Applicant", params.name],
        ["Phone", params.phone],
        ["Email", params.email],
        ["Course", params.course],
        ["Format", params.format],
        ["Submitted", `${submitted} (EAT)`],
      ],
      params.sheetUrl
        ? { label: "View the registration sheet", url: params.sheetUrl }
        : undefined,
    ),
  });
}
