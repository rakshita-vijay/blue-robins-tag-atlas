import type { ProjectSections } from "./types";

export const MAX_PROJECT_TITLE_LENGTH = 500;
export const MAX_PROJECT_SECTION_LENGTH = 20_000;
export const MAX_PROJECT_WEEK_LENGTH = 5_000;
export const MAX_PROJECT_WEEKS = 52;
export const MAX_PROJECT_TAGS = 500;
export const MAX_PROJECT_TAG_LENGTH = 100;
export const MAX_PROJECT_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_JSON_BODY_BYTES = 4 * 1024 * 1024;
export const MAX_AI_CONTENT_LENGTH = 400_000;

const SECTION_TEXT_KEYS = [
  "intro",
  "whatItIs",
  "deliverables",
  "futureScope",
  "stability",
  "additionalInfo",
] as const;

type ProjectInput = {
  id?: number;
  title: string;
  sections: ProjectSections;
  tags: string[];
  file_name: string | null;
  file_path: string | null;
};

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export type SuggestTagsInput = {
  title: string;
  content: string;
  existingTags: string[];
};

export type ClusterTagsInput = {
  tags: string[];
};

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; status: 400 | 413 | 415; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

function isProjectSections(value: unknown): value is ProjectSections {
  if (!isRecord(value)) return false;

  const expectedKeys = [...SECTION_TEXT_KEYS, "weeks"];
  if (
    Object.keys(value).length !== expectedKeys.length ||
    !expectedKeys.every((key) => key in value)
  ) {
    return false;
  }

  if (
    !SECTION_TEXT_KEYS.every(
      (key) =>
        typeof value[key] === "string" &&
        value[key].length <= MAX_PROJECT_SECTION_LENGTH
    )
  ) {
    return false;
  }

  return (
    Array.isArray(value.weeks) &&
    value.weeks.length >= 1 &&
    value.weeks.length <= MAX_PROJECT_WEEKS &&
    value.weeks.every(
      (week) =>
        typeof week === "string" && week.length <= MAX_PROJECT_WEEK_LENGTH
    )
  );
}

function validateTags(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= MAX_PROJECT_TAGS &&
    value.every(
      (tag) =>
        typeof tag === "string" &&
        tag.trim().length > 0 &&
        tag.length <= MAX_PROJECT_TAG_LENGTH
    )
  );
}

export function validateProjectInput(
  value: unknown,
  mode: "create" | "update"
): ValidationResult<ProjectInput> {
  if (!isRecord(value)) {
    return { ok: false, error: "Project data must be an object." };
  }

  if (
    !hasOnlyKeys(value, [
      "id",
      "title",
      "sections",
      "tags",
      "file_name",
      "file_path",
    ])
  ) {
    return { ok: false, error: "Project data contains unsupported fields." };
  }

  if (mode === "create" && "id" in value) {
    return { ok: false, error: "A new project must not include an ID." };
  }

  let id: number | undefined;
  if (mode === "update") {
    if (
      typeof value.id !== "number" ||
      !Number.isSafeInteger(value.id) ||
      value.id <= 0
    ) {
      return { ok: false, error: "A valid project ID is required." };
    }
    id = value.id;
  }

  if (
    typeof value.title !== "string" ||
    value.title.trim().length === 0 ||
    value.title.length > MAX_PROJECT_TITLE_LENGTH
  ) {
    return {
      ok: false,
      error: `Title must be between 1 and ${MAX_PROJECT_TITLE_LENGTH} characters.`,
    };
  }

  if (!isProjectSections(value.sections)) {
    return { ok: false, error: "Project sections are invalid or too long." };
  }

  if (!validateTags(value.tags)) {
    return {
      ok: false,
      error: `Add 1–${MAX_PROJECT_TAGS} tags, each no longer than ${MAX_PROJECT_TAG_LENGTH} characters.`,
    };
  }

  if (
    value.file_name !== null &&
    (typeof value.file_name !== "string" ||
      value.file_name.length === 0 ||
      value.file_name.length > 255)
  ) {
    return { ok: false, error: "The uploaded file name is invalid." };
  }

  if (
    value.file_path !== null &&
    (typeof value.file_path !== "string" ||
      value.file_path.length === 0 ||
      value.file_path.length > 2048)
  ) {
    return { ok: false, error: "The uploaded file path is invalid." };
  }

  return {
    ok: true,
    value: {
      ...(id === undefined ? {} : { id }),
      title: value.title.trim(),
      sections: value.sections,
      tags: value.tags.map((tag) => tag.trim()),
      file_name: value.file_name,
      file_path: value.file_path,
    },
  };
}

export function validateSuggestTagsInput(
  value: unknown
): ValidationResult<SuggestTagsInput> {
  if (!isRecord(value) || !hasOnlyKeys(value, ["title", "content", "existingTags"])) {
    return { ok: false, error: "Suggestion request is invalid." };
  }

  const title = value.title === undefined ? "" : value.title;
  const content = value.content === undefined ? "" : value.content;
  const existingTags = value.existingTags === undefined ? [] : value.existingTags;

  if (
    typeof title !== "string" ||
    title.length > MAX_PROJECT_TITLE_LENGTH ||
    typeof content !== "string" ||
    content.length > MAX_AI_CONTENT_LENGTH ||
    !Array.isArray(existingTags) ||
    existingTags.length > MAX_PROJECT_TAGS ||
    !existingTags.every(
      (tag) =>
        typeof tag === "string" &&
        tag.trim().length > 0 &&
        tag.length <= MAX_PROJECT_TAG_LENGTH
    )
  ) {
    return { ok: false, error: "Suggestion request is invalid or too large." };
  }

  return { ok: true, value: { title, content, existingTags } };
}

export function validateClusterTagsInput(
  value: unknown
): ValidationResult<ClusterTagsInput> {
  if (!isRecord(value) || !hasOnlyKeys(value, ["tags"])) {
    return { ok: false, error: "Tag cleanup request is invalid." };
  }

  const tags = value.tags === undefined ? [] : value.tags;
  if (
    !Array.isArray(tags) ||
    tags.length > MAX_PROJECT_TAGS ||
    !tags.every(
      (tag) =>
        typeof tag === "string" &&
        tag.trim().length > 0 &&
        tag.length <= MAX_PROJECT_TAG_LENGTH
    )
  ) {
    return { ok: false, error: "Tag cleanup request is invalid or too large." };
  }

  return { ok: true, value: { tags } };
}

export async function readJsonBody(
  request: Request,
  maxBytes = MAX_JSON_BODY_BYTES
): Promise<JsonBodyResult> {
  const contentType = request.headers.get("content-type");
  if (
    !contentType ||
    contentType.split(";")[0].trim().toLowerCase() !== "application/json"
  ) {
    return {
      ok: false,
      status: 415,
      error: "Content-Type must be application/json.",
    };
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    if (!/^\d+$/.test(contentLength)) {
      return { ok: false, status: 400, error: "Invalid Content-Length." };
    }
    if (Number(contentLength) > maxBytes) {
      return { ok: false, status: 413, error: "Request body is too large." };
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, status: 400, error: "Request body is required." };
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      return { ok: false, status: 413, error: "Request body is too large." };
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const body: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return { ok: true, value: body };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body." };
  }
}

export function filePathBelongsToUser(
  filePath: string | null,
  userId: string
): boolean {
  if (filePath === null) return true;
  if (!filePath.startsWith(`${userId}/`) || filePath.includes("\\")) return false;
  return !filePath.split("/").some((segment) => segment === "." || segment === "..");
}
