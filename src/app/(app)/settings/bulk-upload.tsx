"use client";

import { Upload } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui";
import { Dialog } from "@/components/ui/dialog";
import { bulkUploadAuditors, bulkUploadFapStaff, type BulkUploadResult } from "./actions";

type Kind = "auditors" | "staff";

const TEMPLATES: Record<Kind, { filename: string; body: string; columns: string }> = {
  auditors: {
    filename: "auditors-template.csv",
    body: "name,organisation,job title,email,phone,employee number,active\n",
    columns: "name (required), organisation, job title, email, phone, employee number, active (yes or no)",
  },
  staff: {
    filename: "fap-staff-template.csv",
    body: "name,organisation,job title,email,phone,employee number,mine access number,qualification,pin expires,pin status,site,active\n",
    columns:
      "name (required), organisation, job title, email, phone, employee number, mine access number, qualification, pin expires (YYYY-MM-DD; active through that date, expired after it, or unknown when blank), pin status (in progress, blocked, or suspended; leave blank to use the expiry date), site (post code), active (yes or no)",
  },
};

function downloadTemplate(kind: Kind) {
  const template = TEMPLATES[kind];
  const url = URL.createObjectURL(new Blob([template.body], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = template.filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function BulkPeopleUpload({ kind, siteCodes }: { kind: Kind; siteCodes?: string[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<BulkUploadResult | null>(null);
  const template = TEMPLATES[kind];
  const title = kind === "auditors" ? "Upload Auditors" : "Upload FAP Staff";

  function close() {
    setOpen(false);
    setText("");
    setFileName(null);
    setResult(null);
  }

  async function submit() {
    setPending(true);
    setResult(null);
    try {
      const next = kind === "auditors" ? await bulkUploadAuditors(text) : await bulkUploadFapStaff(text);
      setResult(next);
    } catch {
      setResult({ created: 0, updated: 0, errors: ["Could not upload the file. Try again."] });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        <Upload className="size-4" /> Upload CSV
      </Button>
      <Dialog open={open} onClose={close} title={title} size="lg">
        <div className="space-y-3 text-sm text-slate-700">
          <p>
            A matching name updates that person. A new name is added. Columns: {template.columns}.
            {kind === "staff" && siteCodes && siteCodes.length > 0
              ? ` Post codes: ${siteCodes.join(", ")}.`
              : null}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50">
              Choose File
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                className="sr-only"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  setResult(null);
                  if (!file) return;
                  setFileName(file.name);
                  setText(await file.text());
                }}
              />
            </label>
            <Button type="button" variant="ghost" onClick={() => downloadTemplate(kind)}>
              Download Template
            </Button>
            {fileName ? <span className="text-xs text-slate-500">{fileName}</span> : null}
          </div>
          <label className="block text-xs font-medium text-slate-600">
            Or Paste CSV
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setFileName(null);
                setResult(null);
              }}
              rows={8}
              className="mt-1 block w-full rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-brand"
              placeholder={template.body.trim()}
            />
          </label>
          {result ? (
            <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
              <p>
                Added {result.created}, updated {result.updated}.
                {result.errors.length === 0 ? " No problems." : ` ${result.errors.length} not imported.`}
              </p>
              {result.errors.slice(0, 8).map((error) => (
                <p key={error} className="text-red-700">
                  {error}
                </p>
              ))}
              {result.errors.length > 8 ? (
                <p className="text-slate-500">And {result.errors.length - 8} more.</p>
              ) : null}
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={close}>
              Close
            </Button>
            <Button type="button" onClick={submit} disabled={pending || !text.trim()}>
              {pending ? "Uploading…" : "Upload"}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
