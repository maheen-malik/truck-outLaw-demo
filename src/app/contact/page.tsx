"use client";

import React, { useState } from "react";
import Heading from "../components/reuseableUI/heading";
import Breadcrumb from "../components/reuseableUI/breadcrumb";
import PrimaryButton from "../components/reuseableUI/primaryButton";
import Input from "../components/reuseableUI/input";

export default function ContactUsPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };
  return (
    <main className="h-full w-full relative">
      <div className="w-full h-screen absolute bg-black/60 backdrop-blur-md z-[1] top-0 left-0 text-center flex items-center justify-center font-primary ">
        <div className="bg-[var(--color-secondary-400)] px-2 py-1 size-fit text-[var(--color-secondary-800)] text-3xl">
          Coming Soon
        </div>
      </div>``
      <div className="container mx-auto max-w-[1276px] ">
        <div className="flex flex-col items-start w-full gap-16 py-24">
          <div className="flex flex-col items-start gap-5 w-full">
            <Breadcrumb
              items={[
                { text: "Home", link: "/" },
                { text: "Contact Us", link: "/contact" },
              ]}
            />
            <Heading content="Contact Us" />
          </div>

          <form
            onSubmit={() => { }}
            className="flex flex-col items-start gap-5 self-stretch w-full"
          >
            <div className="flex w-full gap-3">
              <div className="w-full">
                <Input
                  label="NAME"
                  type="text"
                  name="name"
                  placeholder="Enter Your Full Name"
                  value={formData.name}
                  onChange={handleChange}
                  className="mt-1.5 py-3 px-4 text-sm leading-5 tracking-[-0.035px]"
                />
              </div>

              <div className="w-full">
                <Input
                  label="EMAIL"
                  type="text"
                  name="email"
                  placeholder="Enter Your Email"
                  value={formData.email}
                  onChange={handleChange}
                  className="mt-1.5 py-3 px-4 text-sm leading-5 tracking-[-0.035px]"
                />
              </div>
            </div>
            <div className="flex w-full gap-3">
              <div className="w-full">
                <Input
                  label="PHONE"
                  type="text"
                  name="phone"
                  placeholder="Enter Your Phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="mt-1.5 py-3 px-4 text-sm leading-5 tracking-[-0.035px]"
                />
              </div>

              <div className="w-full">
                <Input
                  label="SUBJECT"
                  type="text"
                  name="subject"
                  placeholder="Enter Your Subject"
                  value={formData.subject}
                  onChange={handleChange}
                  className="mt-1.5 py-3 px-4 text-sm leading-5 tracking-[-0.035px]"
                />
              </div>
            </div>

            <div className="w-full">
              <label className="block uppercase text-sm font-medium text-[var(--color-secondary-800)] pb-2 leading-5 tracking-[-0.035px]">
                Message
              </label>

              <textarea
                name="message"
                placeholder="Type your message here..."
                value={formData.message}
                onChange={handleChange}
                rows={9}
                className="w-full min-h-[50px] mt-1.5 py-3 px-4 text-sm leading-5 tracking-[-0.035px]  text-[var(--color-secondary-800)] ring-1 ring-[var(--color-secondary-200)] focus-visible:ring-[var(--color-secondary-600)] outline-none bg-white disabled:ring-[var(--color-secondary-300)] disabled:bg-[var(--color-secondary-200)] disabled:pointer-events-none"
              />
            </div>
            <div className="flex items-end justify-end w-full pt-3">
              <PrimaryButton
                type="submit"
                content="Submit"
                className="text-base font-semibold leading-[24px] tracking-[-0.04px] py-3 px-4"
              />
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
