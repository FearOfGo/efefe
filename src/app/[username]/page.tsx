import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileView } from "@/components/ProfileView";
import { loadProfilePageData } from "@/lib/profile-data";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { username } = await params;
  const data = await loadProfilePageData(username);

  if (!data) {
    return { title: "Usuario no encontrado - EfeEfe" };
  }

  const title = data.currentPost?.title
    ? `${data.currentPost.title} - /${data.profile.username} | EfeEfe`
    : `/${data.profile.username} | EfeEfe`;

  const description =
    data.currentPost?.caption ||
    data.profile.bio ||
    `Una foto al día de ${data.profile.username} en EfeEfe.`;

  const images = data.currentPost?.image_display_url
    ? [{ url: data.currentPost.image_display_url }]
    : [];

  return {
    title,
    description: description.slice(0, 160),
    openGraph: {
      title,
      description: description.slice(0, 160),
      images,
      type: "article",
    },
    twitter: {
      card: images.length > 0 ? "summary_large_image" : "summary",
      title,
      description: description.slice(0, 160),
      images: images.map((i) => i.url),
    },
  };
}

export default async function UserProfilePage({ params }: PageProps) {
  const { username } = await params;
  const data = await loadProfilePageData(username);

  if (!data) {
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
