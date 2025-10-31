import { gql } from "@apollo/client"

export const GET_TESTIMONIAL_PAGE_TYPE = gql`
  query PageTypeList {
    pageTypes(first: 100, filter: { slugs: "testimonial" }) {
      edges {
        node {
          id
          slug
        }
      }
    }
  }
`
