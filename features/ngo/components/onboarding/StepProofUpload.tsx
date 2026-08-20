"use client";

import React from "react";
import { IconUpload, IconFile, IconX, IconAlertCircle } from "@tabler/icons-react";

interface StepProofUploadProps {
  proofFile: File | null;
  setProofFile: (f: File | null) => void;
  fileError: string | null;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export function StepProofUpload({
  proofFile,
  setProofFile,
  fileError,
  handleFileChange,
  fileInputRef,
}: StepProofUploadProps): React.JSX.Element {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-heading text-xl font-bold text-foreground">
          Legal Verification Proof
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Upload an official registration certificate, 80G/12A certificate, or government
          recognition document.
        </p>
      </div>

      {fileError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <IconAlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{fileError}</span>
        </div>
      ) : null}

      <div
        onClick={() => fileInputRef.current?.click()}
        className={`flex flex-col items-center justify-center rounded-md border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
          proofFile
            ? "border-primary/60 bg-primary/5"
            : "border-border hover:border-primary/40 hover:bg-muted/20"
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".pdf,.png,.jpg,.jpeg"
          className="hidden"
        />

        {proofFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IconFile size={24} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{proofFile.name}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {(proofFile.size / (1024 * 1024)).toFixed(2)} MB • {proofFile.type}
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setProofFile(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-destructive hover:underline mt-1"
            >
              <IconX size={14} />
              <span>Remove document</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <IconUpload size={24} />
            </div>
            <div>
              <span className="text-sm font-semibold text-foreground">
                Click to upload or drag &amp; drop
              </span>
              <p className="text-xs text-muted-foreground mt-1">
                PDF, JPG, or PNG (Max file size: 5 MB)
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-md border border-border/80 bg-muted/20 p-3.5 text-xs text-muted-foreground">
        <strong className="text-foreground block mb-1">Privacy Notice:</strong>
        Uploaded verification documents are stored securely in encrypted private buckets
        and are only accessible by platform administrators during the review process.
      </div>
    </div>
  );
}
