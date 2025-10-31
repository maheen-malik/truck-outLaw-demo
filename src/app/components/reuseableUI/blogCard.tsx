import Image from "next/image";
import Link from "next/link";

export interface CategoryCardProps {
  id: string;
  title: string;
  image: string;
  slug: string;
}

export const BlogCard = ({ id, title, image, slug }: CategoryCardProps) => {
  return (
    <Link
      href={`/blog/${slug}`}
      key={id}
      className="flex flex-col gap-3 overflow-hidden hover:shadow-lg h-full transition-all duration-20 "
    >
      <Image
        src={image}
        alt={title}
        width={0}
        height={0}
        sizes="100vw"
        className="w-full h-[203px] object-cover transition-transform duration-300 group-hover:scale-105"
      />

      <div className="w-full">
        <p className="font-semibold leading-7 -tracking-[0.06px] font-secondary text-xl line-clamp-2 ">
          {title}
        </p>
      </div>
    </Link>
  );
};