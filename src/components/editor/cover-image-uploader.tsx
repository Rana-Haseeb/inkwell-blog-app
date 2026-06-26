"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/lib/uploadthing";

interface CoverImageUploaderProps {
  value?: string | null;
  onChange: (url: string | null) => void;
}

/**
 * Cover image picker backed by UploadThing's drag-and-drop dropzone. Shows a
 * preview with a remove button once an image is set.
 */
export function CoverImageUploader({ value, onChange }: CoverImageUploaderProps) {
  if (value) {
    return (
      <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-lg border bg-muted">
        <Image
          src={value}
          alt="Post cover"
          fill
          sizes="(max-width: 768px) 100vw, 720px"
          className="object-cover"
        />
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute right-2 top-2 shadow-sm"
          onClick={() => onChange(null)}
          aria-label="Remove cover image"
        >
          <X className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <UploadDropzone
      endpoint="imageUploader"
      onClientUploadComplete={(res) => {
        const url = res?.[0]?.ufsUrl ?? res?.[0]?.url;
        if (url) {
          onChange(url);
          toast.success("Cover image uploaded");
        }
      }}
      onUploadError={(error: Error) => {
        toast.error(error.message || "Failed to upload cover image");
      }}
      appearance={{
        container:
          "rounded-lg border-2 border-dashed border-border bg-muted/30 px-6 py-10 transition-colors hover:bg-muted/50 ut-uploading:opacity-70",
        label: "text-sm font-medium text-foreground hover:text-primary",
        allowedContent: "text-xs text-muted-foreground",
        button:
          "bg-primary text-primary-foreground text-sm font-medium px-4 after:bg-primary/40",
      }}
    />
  );
}
