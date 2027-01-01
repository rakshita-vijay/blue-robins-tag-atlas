import { NextResponse, type NextRequest } from "next/server";
import { composeContent } from "@/lib/sections";
import { createClient } from "@/lib/supabase/server";
import {
  filePathBelongsToUser,
  MAX_JSON_BODY_BYTES,
  readJsonBody,
  validateProjectInput,
} from "@/lib/input-validation";

async function saveProject(
  request: NextRequest,
  mode: "create" | "update"
) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("Project save authentication check failed:", authError.code);
    return NextResponse.json(
      { error: "Could not verify your session. Please try again." },
      { status: 503 }
    );
  }

  if (!user) {
    return NextResponse.json({ error: "Sign in to save projects." }, { status: 401 });
  }

  const parsedBody = await readJsonBody(request, MAX_JSON_BODY_BYTES);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: parsedBody.error },
      { status: parsedBody.status }
    );
  }

  const validation = validateProjectInput(parsedBody.value, mode);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const project = validation.value;
  if (!filePathBelongsToUser(project.file_path, user.id)) {
    return NextResponse.json(
      { error: "The uploaded file path is invalid." },
      { status: 400 }
    );
  }

  const payload = {
    title: project.title,
    content: composeContent(project.sections),
    sections: project.sections,
    tags: project.tags,
    file_name: project.file_name,
    file_path: project.file_path,
  };

  if (mode === "update" && project.id === undefined) {
    return NextResponse.json(
      { error: "A valid project ID is required." },
      { status: 400 }
    );
  }

  const result =
    mode === "create"
      ? await supabase
          .from("projects")
          .insert({ ...payload, user_id: user.id })
          .select("id")
          .single()
      : await supabase
          .from("projects")
          .update(payload)
          .eq("id", project.id)
          .select("id")
          .maybeSingle();

  if (result.error) {
    console.error("Project save failed:", result.error.code);
    return NextResponse.json(
      { error: "Could not save the project. Please try again." },
      { status: 500 }
    );
  }

  if (mode === "update" && !result.data) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json(
    { ok: true },
    { status: mode === "create" ? 201 : 200 }
  );
}

export async function POST(request: NextRequest) {
  return saveProject(request, "create");
}

export async function PATCH(request: NextRequest) {
  return saveProject(request, "update");
}
