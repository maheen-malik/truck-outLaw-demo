"use client";
import { SwiperArrowIconLeft } from "@/app/utils/svgs/swiperArrowIconLeft";
import { SwiperArrowIconRight } from "@/app/utils/svgs/swiperArrowIconRight";
import React, { Suspense } from "react";
import {
  A11y,
  Keyboard,
  Mousewheel,
  Navigation,
  Pagination,
  Scrollbar,
} from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { CategoryCard } from "../reuseableUI/categoryCard";
import { CategorySkeleton } from "../reuseableUI/categorySkeleton";
import Heading from "../reuseableUI/heading";
import CommonButton from "../reuseableUI/commonButton";

interface Category {
  id: string;
  name: string;
  backgroundImage?: {
    url: string;
  } | null;
  slug: string;
  description?: string;
}

interface CategorySwiperProps {
  categories: Category[];
}

const CategorySwiper: React.FC<CategorySwiperProps> = ({ categories }) => {
  return (
    <div className="container mx-auto">
      <div className="flex w-full items-center justify-between ">
        <Heading content="Shop by Category" />
        <div className="hidden lg:flex gap-4 items-center">
          <button
            style={{
              backgroundColor: "var(--color-secondary-200)",
              color: "var(--color-secondary-800)",
            }}
            className="p-2 rounded-full disabled:opacity-50 cursor-pointer category-prev"
          >
            <span className="size-6 block">{SwiperArrowIconLeft}</span>
          </button>
          <button
            style={{
              backgroundColor: "var(--color-secondary-200)",
              color: "var(--color-secondary-800)",
            }}
            className="p-2 rounded-full disabled:opacity-50 cursor-pointer category-next"
          >
            <span className="size-6 flex-shrink-0 block">
              {SwiperArrowIconRight}
            </span>
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:hidden mt-8 ">
        {(categories && categories.length >= 6
          ? categories.slice(0, 6)
          : categories
        )?.map((c) => (
          <Suspense
            key={c?.id}
            fallback={<CategorySkeleton variant="swiper" />}
          >
            <CategoryCard
              id={c?.id}
              name={c?.name}
              image={c?.backgroundImage?.url ?? "/images/categoryfallback.png"}
              href={`/category/${encodeURIComponent(c?.slug || c?.name.toLowerCase().replace(/\s+/g, '-'))}`}
              description={c?.description ?? ""}
            />
          </Suspense>
        ))}

        <CommonButton variant="tertiary" content={"View All"} className="p-0 mt-8 w-fit" />
      </div>
      <div className="relative hidden lg:block">
        <Swiper
          key={`swiper_category`}
          threshold={6}
          spaceBetween={12}
          // pagination={{ clickable: true }}
          speed={800}
          slidesPerView={"auto"}
          modules={[
            Navigation,
            Scrollbar,
            A11y,
            Keyboard,
            Mousewheel,
            Pagination,
          ]}
          navigation={{ prevEl: ".category-prev", nextEl: ".category-next" }}
          mousewheel={{
            enabled: true,
            forceToAxis: true,
            releaseOnEdges: true,
          }}
          keyboard={{
            enabled: true,
            onlyInViewport: true,
          }}
          className="w-full mt-8 lg:mt-16  relative h-full [&_.swiper-pagination-bullet]:!bg-[var(--color-secondary-50) [&_.swiper-pagination-bullet-active]:!bg-[var(--color-secondary-500) [&_.swiper-pagination]:-bottom-10"
        >
          {categories.map((c) => (
            <SwiperSlide className="max-w-[246px]" key={c?.id}>
              <Suspense fallback={<CategorySkeleton variant="swiper" />}>
                <CategoryCard
                  id={c?.id}
                  name={c?.name}
                  image={
                    c?.backgroundImage?.url ?? "/images/categoryfallback.png"
                  }
                  href={`/category/${encodeURIComponent(c?.slug || c?.name.toLowerCase().replace(/\s+/g, '-'))}`}
                  description={c?.description ?? ""}
                />
              </Suspense>
            </SwiperSlide>
          ))}
        </Swiper>
        {categories?.length > 5 && (
          <button className="category-next pointer-events-none w-full bg-noise-right rounded-r max-w-[95px] h-full absolute -right-0.5 top-0 z-10 disabled:hidden " />
        )}
      </div>
    </div>
  );
};

export default CategorySwiper;
