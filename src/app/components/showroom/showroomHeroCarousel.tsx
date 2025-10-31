"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import CommonButton from "../reuseableUI/commonButton";
import EmptyState from "../reuseableUI/emptyState";
import { SearchByVehicle } from "../reuseableUI/searchByVehicle";

interface HeroSlide {
  id: number;
  image: string;
  alt: string;
  title: string;
  description: string;
}

const defaultSlides = [
  {
    id: 1,
    image: "/images/ford.jpg",
    alt: "Slide 3",
    title: "Off-Road Power",
    description: "Go beyond the limits.",
  },
  {
    id: 2,
    image: "/images/ford.jpg",
    alt: "Slide 3",
    title: "Off-Road Power",
    description: "Go beyond the limits.",
  },
];

interface ShowroomHeroCarouselProps {
  slides?: HeroSlide[];
}

export const ShowroomHeroCarousel = ({ slides }: ShowroomHeroCarouselProps) => {
  const prevRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const slidesToUse = slides && slides.length > 0 ? slides : defaultSlides;

  if (!slidesToUse || slidesToUse.length === 0) {
    return (
      <div className="relative w-full h-[800px] md:h-[680px] mx-auto flex items-center justify-center">
        <EmptyState
          text="No hero content available"
          textParagraph="Please check back later for featured content"
          className="h-full"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full mx-auto">
      <Swiper
        modules={[Navigation, Pagination]}
        navigation={{
          prevEl: prevRef.current,
          nextEl: nextRef.current,
        }}
        onBeforeInit={(swiper) => {
          if (
            swiper.params.navigation &&
            typeof swiper.params.navigation !== "boolean"
          ) {
            swiper.params.navigation.prevEl = prevRef.current;
            swiper.params.navigation.nextEl = nextRef.current;
          }
        }}
        pagination={{ clickable: true }}
        loop
        slidesPerView={1}
        autoHeight={false}
        className="w-full h-[600px] md:h-[500px] lg:h-[600px] [&_.swiper-pagination-bullet]:!bg-white [&_.swiper-pagination-bullet-active]:!bg--500 [&_.swiper-pagination]:!bottom-6 lg:[&_.swiper-pagination]:!bottom-[96px]"
      >
        {slidesToUse.map((slide) => (
          <SwiperSlide key={slide.id}>
            <div className="absolute inset-0 bg-black/60 z-[1]" />
            <div
              className="w-full h-full bg-cover"
              style={{ backgroundImage: `url(${slide?.image})` }}
            >
              <div className="relative z-[2] flex flex-col lg:flex-row item-start lg:items-center justify-between gap-8 lg:container lg:mx-auto pt-12 pb-20 px-4 md:py-16 md:px-6 lg:p-0 lg:py-24">
                <div className="text-left w-full lg:max-w-[1016px]">
                  <div className="w-full flex flex-wrap justify-start pb-2 lg:pb-5">
                    <h2
                      style={{ color: "var(--color-secondary-50)" }}
                      className="font-primary text-3xl md:text-4xl lg:text-7xl tracking-[-0.18px] uppercase"
                    >
                      {slide.title}
                    </h2>
                  </div>

                  <div className="w-full lg:max-w-[1016px] flex flex-wrap justify-start pb-10">
                    <p
                      style={{ color: "var(--color-secondary-300)" }}
                      className="font-secondary font-normal text-xs md:text-lg lg:text-2xl tracking-[-0.06px] w-full lg:max-w-[816px] "
                    >
                      {slide.description}
                    </p>
                  </div>
                  <CommonButton
                    content="Shop Now"
                    className="leading-6 py-2 md:py-3"
                    variant="primary"
                    onClick={() => router.push("/shop")}
                  />
                </div>

                {/* Right Search Box */}
                <div className="w-full lg:max-w-[420px]">
                  <SearchByVehicle />
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Custom Previous Arrow (Left) */}
      {/* <div
        ref={prevRef}
        className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 cursor-pointer p-2 bg-white/90 hover:bg-amber-500 group transition-colors rounded-full"
      >
        <svg
          className="w-6 h-6 text-amber-500 group-hover:text-white transition-colors"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </div> */}

      {/* Custom Next Arrow (Right) */}
      {/* <div
        ref={nextRef}
        className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 cursor-pointer p-2 bg-white/90 hover:bg-amber-500 group transition-colors rounded-full"
      >
        <svg
          className="w-6 h-6 text-amber-500 group-hover:text-white transition-colors"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </div> */}
    </div>
  );
};
