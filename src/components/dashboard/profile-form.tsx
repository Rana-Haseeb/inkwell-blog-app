"use client";

import { useRef, useState, useTransition } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { updateProfile } from "@/actions/profile";
import { useUploadThing } from "@/lib/uploadthing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ProfileFormProps {
  user: {
    name: string | null;
    bio: string | null;
    image: string | null;
    email: string | null;
    role: string;
    createdAt: Date;
  };
}

export function ProfileForm({ user }: ProfileFormProps) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(user.name ?? "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [image, setImage] = useState<string | null>(user.image ?? null);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = (user.name ?? user.email ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const { startUpload } = useUploadThing("imageUploader", {
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.ufsUrl ?? res?.[0]?.url;
      if (url) {
        setImage(url);
        toast.success("Avatar uploaded");
      }
      setAvatarUploading(false);
    },
    onUploadError: (err) => {
      toast.error(err.message || "Failed to upload avatar");
      setAvatarUploading(false);
    },
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    void startUpload([file]);
    // reset so same file can be re-selected
    e.target.value = "";
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.");
      return;
    }

    startTransition(async () => {
      const result = await updateProfile({ name: name.trim(), bio: bio.trim() || undefined, image });

      if (!result.success) {
        const firstField = result.fieldErrors
          ? Object.values(result.fieldErrors)[0]?.[0]
          : undefined;
        toast.error(firstField ?? result.error);
        return;
      }

      // Refresh JWT so the session picks up updated name/avatar immediately.
      await updateSession();
      router.refresh();
      toast.success("Profile updated.");
    });
  }

  const busy = isPending || avatarUploading;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>
          Update your name, avatar, and bio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar */}
          <div className="flex items-center gap-5">
            <div className="relative size-20 shrink-0 overflow-hidden rounded-full border bg-muted">
              {image ? (
                <Image
                  src={image}
                  alt={name || "Avatar"}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <span className="flex size-full items-center justify-center text-xl font-semibold text-muted-foreground">
                  {initials}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
              >
                {avatarUploading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Camera className="size-4" />
                )}
                {avatarUploading ? "Uploading…" : "Change avatar"}
              </Button>
              {image ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  onClick={() => setImage(null)}
                >
                  <X className="size-4" />
                  Remove
                </Button>
              ) : null}
              <p className="text-xs text-muted-foreground">
                JPG, PNG or WebP · max 4 MB
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Display name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={50}
              required
              disabled={busy}
            />
          </div>

          {/* Email (read-only) */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={user.email ?? ""}
              readOnly
              disabled
              className="cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground">
              Email cannot be changed.
            </p>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio">Bio</Label>
            <Textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell readers a little about yourself…"
              rows={3}
              maxLength={300}
              disabled={busy}
            />
            <p className="text-xs text-muted-foreground text-right">
              {bio.length} / 300
            </p>
          </div>

          {/* Role + member since */}
          <div className="flex flex-wrap gap-4 rounded-lg bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
            <span>
              Role:{" "}
              <span className="font-medium capitalize text-foreground">
                {user.role.toLowerCase()}
              </span>
            </span>
            <span>
              Member since:{" "}
              <span className="font-medium text-foreground">
                {new Date(user.createdAt).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </span>
          </div>

          <Button type="submit" disabled={busy}>
            {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            Save changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
