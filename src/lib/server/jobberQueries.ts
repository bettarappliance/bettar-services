/**
 * All Jobber GraphQL used by the caller lookup lives here (read-only).
 * If Jobber reports an unknown field, check the schema in the Developer
 * Center (Test in GraphiQL > Documentation) and fix the name here.
 */

export const FIND_CLIENTS = /* GraphQL */ `
  query FindClients($term: String!) {
    clients(first: 10, searchTerm: $term) {
      nodes {
        id
        name
        phones { number }
        billingAddress { street1 city province }
      }
    }
  }
`;

export const CLIENT_HISTORY = /* GraphQL */ `
  query ClientHistory($id: EncodedId!) {
    client(id: $id) {
      id
      name
      createdAt
      jobberWebUri
      phones { number }
      emails { address }
      billingAddress { street1 city province postalCode }
      tags(first: 10) { nodes { label } }
      jobs(first: 20) {
        totalCount
        nodes {
          id
          jobNumber
          title
          jobStatus
          createdAt
          completedAt
          total
          jobberWebUri
          instructions
          property { address { street1 city } }
          customFields {
            __typename
            ... on CustomFieldDropdown { label valueDropdown }
            ... on CustomFieldText { label valueText }
          }
          lineItems(first: 3) { nodes { name description } }
          visits(first: 4) {
            nodes {
              id
              title
              startAt
              endAt
              isComplete
              assignedUsers(first: 3) { nodes { name { full } } }
            }
          }
        }
      }
      requests(first: 5) { nodes { id title requestStatus createdAt jobberWebUri } }
      quotes(first: 5) { nodes { id quoteNumber title quoteStatus createdAt jobberWebUri amounts { total } } }
      invoices(first: 10) { nodes { id invoiceNumber subject invoiceStatus jobberWebUri amounts { invoiceBalance } } }
    }
  }
`;

import type { RawCustomField, RawLineItem } from "@/lib/jobDetails";

export const DAY_VISITS = /* GraphQL */ `
  query DayVisits($after: String, $from: ISO8601DateTime!, $to: ISO8601DateTime!) {
    visits(first: 50, after: $after, filter: { startAt: { after: $from, before: $to } }) {
      nodes {
        startAt
        allDay
        isComplete
        title
        assignedUsers(first: 4) { nodes { name { full } } }
        job { title property { address { city postalCode } } }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

type Nodes<T> = { nodes: T[] } | null;

export type RawDayVisit = {
  startAt: string | null;
  allDay: boolean;
  isComplete: boolean;
  title: string | null;
  assignedUsers: Nodes<{ name: { full: string } | null }>;
  job: { title: string | null; property: { address: { city?: string; postalCode?: string } | null } | null } | null;
};

export type RawClient = {
  id: string;
  name: string;
  createdAt: string | null;
  jobberWebUri: string | null;
  phones: { number: string }[] | null;
  emails: { address: string }[] | null;
  billingAddress: { street1?: string; city?: string; province?: string; postalCode?: string } | null;
  tags: Nodes<{ label: string }>;
  jobs: (Nodes<{
    id: string;
    jobNumber: number;
    title: string | null;
    jobStatus: string | null;
    createdAt: string;
    completedAt: string | null;
    total: number | null;
    jobberWebUri: string | null;
    instructions: string | null;
    property: { address: { street1?: string; city?: string } | null } | null;
    customFields: RawCustomField[] | null;
    lineItems: Nodes<RawLineItem>;
    visits: Nodes<{
      id: string;
      title: string | null;
      startAt: string | null;
      endAt: string | null;
      isComplete: boolean;
      assignedUsers: Nodes<{ name: { full: string } | null }>;
    }>;
  }> & { totalCount?: number | null });
  requests: Nodes<{ id: string; title: string | null; requestStatus: string | null; createdAt: string; jobberWebUri: string | null }>;
  quotes: Nodes<{ id: string; quoteNumber: number | null; title: string | null; quoteStatus: string | null; createdAt: string; jobberWebUri: string | null; amounts: { total: number | null } | null }>;
  invoices: Nodes<{ id: string; invoiceNumber: string | null; subject: string | null; invoiceStatus: string | null; jobberWebUri: string | null; amounts: { invoiceBalance: number | null } | null }>;
};

export type RawMatch = {
  id: string;
  name: string;
  phones: { number: string }[] | null;
  billingAddress: { street1?: string; city?: string; province?: string } | null;
};
