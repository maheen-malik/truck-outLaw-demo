import React from "react";
import Image from "next/image";
import Link from "next/link";
import Breadcrumb from "@/app/components/reuseableUI/breadcrumb";
import Heading from "@/app/components/reuseableUI/heading";
import { BlogPostContent, blogPosts } from "../constant";

const getBlogPost = (slug: string) => {
  return blogPosts.find((post) => post.slug === slug);
};

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const post = getBlogPost(slug);

  if (!post) {
    return (
      <main className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-3xl font-bold mb-4">Post Not Found</h1>
        <p className="mb-6">The requested blog post could not be found.</p>
        <Link href="/blog" className="text-primary-600 hover:underline">
          ← Back to Blog
        </Link>
      </main>
    );
  }

  return (
    <main className="h-full w-full">
      <div className="container mx-auto max-w-[1276px] ">
        <div className="flex flex-col items-start w-full gap-12 py-24">
          <div className="flex flex-col items-start gap-5 w-full">
            <Breadcrumb
              items={[
                { text: "Home", link: "/" },
                { text: "BLOGS", link: "/blog" },
                { text: post.title, link: `/blog/${post.slug}` },
              ]}
            />
            <Heading content={post.title} />
          </div>
          <div className="w-full flex flex-col items-start gap-8">
            <div className="w-full">
              <p className="text-lg leading-7 tracking-[-0.045px]">{post.excerpt}</p>
            </div>
            <div className="w-full">
              <Image
                src={post.image}
                alt={post.title}
                width={1276}
                height={531}
                className="w-full h-[531px] object-cover bg-no-repeat transition-transform duration-300 self-stretch group-hover:scale-105"
              />
            </div>
            <BlogHeader title={BlogPostContent.title} description={BlogPostContent.description} />
            <BlogHeader title={BlogPostContent.subtitle} description={BlogPostContent.desc} />

            {BlogPostContent.components.map((item) => (
              <div key={item.id} className="flex flex-col items-start gap-3 w-full">
                <h3 className="text-xl font-semibold leading-7 tracking-[-0.05px] uppercase">
                  {item.id}. {item.title}
                </h3>
                {item.description && <p className="text-lg leading-7 tracking-[-0.045px]">{item.description}</p>}
                {item.specs && (
                  <ul className="list-disc ml-6 text-lg leading-7 tracking-[-0.045px]">
                    {item.specs.map((spec, i) => (
                      <li key={i}>{spec}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <BlogHeader title={BlogPostContent.title} description={BlogPostContent.description} />
          </div>
        </div>
      </div>
    </main>
  );
}


const BlogHeader = ({ title, description }: { title: string; description: string }) => {
  return (
    <div className="w-full flex flex-col items-start gap-3">
      <h2 className="text-3xl font-semibold leading-9 tracking-[-0.075px] uppercase">
        {title}
      </h2>
      <p className="text-lg leading-7 tracking-[-0.045px]">
        {description}
      </p>
    </div>
  );
};
