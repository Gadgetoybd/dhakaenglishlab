export type HeaderLinkItem = {
  label: string;
  href: string;
  /** Renders as a button; use with SiteHeader `onStudentLogout`. */
  isLogout?: boolean;
};

const CORE_LINKS: HeaderLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Course", href: "/#lessons" },
  { label: "Reading", href: "/reading" },
  { label: "Mock Test", href: "/mock-tests" },
  { label: "Contact", href: "/#contact" },
  { label: "Admission", href: "/admission" },
];

export function getHeaderLinks(options?: {
  includeReading?: boolean;
  studentLoggedIn?: boolean;
}): HeaderLinkItem[] {
  if (options?.studentLoggedIn) {
    return [
      { label: "Home", href: "/" },
      { label: "Dashboard", href: "/student" },
      { label: "Mock Test", href: "/mock-tests" },
      { label: "Logout", href: "#", isLogout: true },
    ];
  }

  return [...CORE_LINKS, { label: "Student Login", href: "/student/login" }];
}
