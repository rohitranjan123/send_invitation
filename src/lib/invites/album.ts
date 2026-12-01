import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { validSlug } from "./store";

/**
 * The shared photo album on a live invite: guests add photos from the
 * celebration, the host can hide any of them. Photos are resized and
 * stripped of location and camera data before they are kept.
 */
export type AlbumPhoto = {
  id: string;
  by: string;
  caption: string;
  width: number;
  height: number;
  hidden: boolean;
  at: number;
};

const DATA = path.join(/* turbopackIgnore: true */ process.cwd(), "data");
const listFile = (slug: string) => path.join(DATA, "albums", `${slug}.json`);
export const photoDir = (slug: string) => path.join(DATA, "uploads", "album", slug);

export const MAX_ALBUM_PHOTOS = 1500;
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

export function getAlbum(slug: string): AlbumPhoto[] {
  if (!validSlug(slug)) return [];
  try {
    return JSON.parse(readFileSync(listFile(slug), "utf8"));
  } catch {
    return [];
  }
}

function saveAlbum(slug: string, photos: AlbumPhoto[]) {
  const p = listFile(slug);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(`${p}.tmp`, JSON.stringify(photos, null, 1));
  renameSync(`${p}.tmp`, p);
}

/** Store one photo: a 2000 px copy to view and download, and a 600 px thumbnail. */
export async function addPhoto(slug: string, input: Buffer, by: string, caption: string): Promise<AlbumPhoto> {
  const base = sharp(input, { failOn: "none" }).rotate();
  const full = await base.clone().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  const thumb = await base.clone().resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).webp({ quality: 74 }).toBuffer();
  const id = randomBytes(9).toString("base64url");
  const dir = photoDir(slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${id}.webp`), full.data);
  writeFileSync(path.join(dir, `${id}-t.webp`), thumb);
  const photo: AlbumPhoto = { id, by, caption, width: full.info.width, height: full.info.height, hidden: false, at: Date.now() };
  const photos = getAlbum(slug);
  photos.push(photo);
  saveAlbum(slug, photos);
  return photo;
}

export function setHidden(slug: string, id: string, hidden: boolean) {
  const photos = getAlbum(slug);
  const p = photos.find((x) => x.id === id);
  if (!p) return false;
  p.hidden = hidden;
  saveAlbum(slug, photos);
  return true;
}

/** Remove a photo for good (host only). */
export function removePhoto(slug: string, id: string) {
  const photos = getAlbum(slug);
  const i = photos.findIndex((x) => x.id === id);
  if (i < 0) return false;
  photos.splice(i, 1);
  saveAlbum(slug, photos);
  for (const name of [`${id}.webp`, `${id}-t.webp`]) {
    const f = path.join(photoDir(slug), name);
    if (existsSync(f)) unlinkSync(f);
  }
  return true;
}
