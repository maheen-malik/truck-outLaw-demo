import React from "react";

interface SkeletonLoaderProps {
  type?: "card" | "text" | "image" | "hero" | "category" | "product";
  count?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  type = "card",
  count = 1,
  className,
}) => {
  const renderSkeleton = () => {
    switch (type) {
      case "hero":
        return (
          <div
            className={`relative w-full h-[500px] md:h-[600px] bg-gray-200 animate-pulse rounded-lg ${
              className ?? ""
            }`}
          >
            <div className="absolute inset-0 flex flex-col justify-center items-start px-8 md:px-16">
              <div className="h-12 w-3/4 bg-gray-300 rounded mb-4"></div>
              <div className="h-6 w-1/2 bg-gray-300 rounded mb-6"></div>
              <div className="h-10 w-32 bg-gray-300 rounded"></div>
            </div>
          </div>
        );

      case "category":
        return (
          <div
            className={`group block border border-gray-200 rounded-md overflow-hidden bg-white ${
              className ?? ""
            }`}
          >
            <div className="relative w-full h-[246px] bg-gray-200 animate-pulse">
              <div className="absolute top-0 flex flex-col justify-between w-full h-full z-10 p-8">
                <div className="h-16 w-full bg-gray-300 rounded "></div>
                <div className="h-6 w-1/2 bg-gray-300 rounded "></div>
              </div>
            </div>
          </div>
        );

      case "product":
        return (
          <div
            className={`group block border border-gray-200 rounded-md overflow-hidden bg-white ${
              className ?? ""
            }`}
          >
            <div className="relative w-full h-48 bg-gray-200 animate-pulse" />
            <div className="p-3">
              <div className="h-4 bg-gray-200 rounded w-4/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
            </div>
          </div>
        );

      case "text":
        return (
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded w-full"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </div>
        );

      default:
        return (
          <div
            className={`bg-gray-200 animate-pulse rounded ${className ?? ""}`}
          />
        );
    }
  };

  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <React.Fragment key={index}>{renderSkeleton()}</React.Fragment>
      ))}
    </>
  );
};
