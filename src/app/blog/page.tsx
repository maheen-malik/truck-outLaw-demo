"use client"
import React, { Suspense, useState } from "react";
import Heading from "../components/reuseableUI/heading";
import Breadcrumb from "../components/reuseableUI/breadcrumb";
import CategorySkeleton from "../components/reuseableUI/categorySkeleton";
import { BlogCard } from "../components/reuseableUI/blogCard";
import { ChevronDownIcon } from "../utils/svgs/chevronDownIcon";
import ReactPaginate from "react-paginate";
import { blogPosts } from "./constant";



export default function BlogPage() {
  const [totalCount] = useState(9);
  const [currentPage] = useState(1);
  const pageSize = 9;
  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <main className="h-full w-full relative">
      <div className="w-full h-full absolute bg-black/60 backdrop-blur-md z-[1] top-0 left-0 text-center flex items-center justify-center font-primary ">
        <div className="bg-[var(--color-secondary-400)] px-2 py-1 size-fit text-[var(--color-secondary-800)] text-3xl">
          Coming Soon
        </div>
      </div>
      <div className="container mx-auto max-w-[1276px] ">
        <div className="flex flex-col items-start w-full gap-16 py-24">
          <div className="flex flex-col items-start gap-5 w-full">
            <Breadcrumb
              items={[
                { text: "Home", link: "/" },
                { text: "BLOGS", link: "/blog" },
              ]}
            />
            <Heading content="Blogs" />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-8">
            {blogPosts.map((blog) => (
              <Suspense
                key={blog.id}
                fallback={<CategorySkeleton variant="grid" />}
              >
                <BlogCard
                  key={blog.id}
                  id={String(blog.id)}
                  title={blog.title}
                  image={blog.image}
                  slug={blog.slug}
                />
              </Suspense>
            ))}
          </div>
          {blogPosts?.length > 0 && (
            <div className="flex justify-center items-center w-full">
              <ReactPaginate
                pageCount={totalPages}
                forcePage={Math.max(
                  0,
                  Math.min(totalPages - 1, currentPage - 1)
                )}
                onPageChange={() => { }}
                marginPagesDisplayed={1}
                pageRangeDisplayed={2}
                previousLabel={
                  <p className="flex items-center gap-1">
                    <span className="size-5 text-black rotate-90">
                      {ChevronDownIcon}
                    </span>
                    Prev
                  </p>
                }
                nextLabel={
                  <p className="flex items-center gap-1 !text-[var(--color-secondary-600)] font-semibold">
                    Next
                    <span className="size-5 -rotate-90">{ChevronDownIcon}</span>
                  </p>
                }
                renderOnZeroPageCount={undefined}
                containerClassName="flex items-center justify-center gap-2 font-secondary"
                pageClassName="list-none"
                pageLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-900 hover:opacity-80"
                previousClassName="list-none"
                previousLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-700 hover:opacity-80 flex items-center gap-1"
                nextClassName="list-none"
                nextLinkClassName="px-3 py-2 !text-base bg-[var(--color-secondary-200)] text-gray-700 hover:opacity-80 flex items-center gap-1"
                activeClassName="list-none"
                activeLinkClassName="px-3 py-2 !text-base !bg-[var(--color-primary-600)] text-white border border-[var(--color-primary-600)]"
                disabledClassName="opacity-50 pointer-events-none"
                breakLabel={"..."}
                breakLinkClassName="px-2 !text-base text-gray-500"
              />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
