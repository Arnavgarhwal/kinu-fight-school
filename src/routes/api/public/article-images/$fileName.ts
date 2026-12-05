import { createFileRoute } from "@tanstack/react-router";

const imageTypes: Record<string, string> = {
  avif: "image/avif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export const Route = createFileRoute("/api/public/article-images/$fileName")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const fileName = params.fileName;
        if (!/^[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp|avif)$/i.test(fileName)) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: article, error: articleError } = await supabaseAdmin.from("articles")
          .select("id")
          .eq("cover_image_path", fileName)
          .eq("status", "published")
          .maybeSingle();
        if (articleError) return new Response("Image unavailable", { status: 503 });
        if (!article) return new Response("Not found", { status: 404 });

        const { data: image, error: imageError } = await supabaseAdmin.storage
          .from("academy-article-images")
          .download(fileName);
        if (imageError || !image) return new Response("Not found", { status: 404 });
        const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
        const contentType = imageTypes[extension];
        if (!contentType) return new Response("Not found", { status: 404 });

        return new Response(await image.arrayBuffer(), {
          headers: {
            "Cache-Control": "public, max-age=31536000, immutable",
            "Content-Type": contentType,
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});