import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/dashboard",
          "/patients",
          "/prescriptions",
          "/medicines",
          "/medicine-database",
          "/clinical-library",
          "/clinical-libraries",
          "/repertory",
          "/clinic",
          "/settings",
          "/super-admin",
          "/register",
          "/setup-super-admin",
          "/api/",
        ],
      },
    ],
    sitemap: "https://dr.noorulqamar.com/sitemap.xml",
  };
}
