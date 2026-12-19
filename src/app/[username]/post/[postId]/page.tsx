import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileView } from "@/components/ProfileView";
import { loadProfilePageData } from "@/lib/profile-data";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string; postId: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username, postId } = await params;
  const data = await loadProfilePageData(username, postId);

  if (!data || !data.currentPost) {
    return { title: "Publicacion no encontrada - EfeEfe" };
  }

  const title = data.currentPost.title
    ? `${data.currentPost.title} - /${data.profile.username} | EfeEfe`
    : `/${data.profile.username} | EfeEfe`;

  const description =
    data.currentPost.caption ||
    `Publicacion de ${data.profile.username} en EfeEfe.`;

  return {
    title,
    description: description.slice(0, 160),
    openGraph: {
      title,
      description: description.slice(0, 160),
      images: [{ url: data.currentPost.image_display_url }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description.slice(0, 160),
      images: [data.currentPost.image_display_url],
    },
  };
}

export default async function UserPostPage({ params }: PageProps) {
  const { username, postId } = await params;
  const data = await loadProfilePageData(username, postId);

  if (!data || !data.currentPost) {
    notFound();
  }

  return (
    <>
      <SiteHeader />
      <ProfileView
        profile={data.profile}
        currentPost={data.currentPost}
        prevPostId={data.prevPostId}
        nextPostId={data.nextPostId}
        recentThumbs={data.recentThumbs}
        comments={data.comments}
        favorites={data.favorites}
        isFollowing={data.isFollowing}
        currentUserId={data.currentUserId}
      />
    </>
  );
}
