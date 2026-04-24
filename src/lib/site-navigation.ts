export type HeaderLinkItem = {
  label: string;
  href: string;
  /** Renders as a button; use with SiteHeader `onStudentLogout`. */
  isLogout?: boolean;
};

const CORE_LINKS: HeaderLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Live Courses", href: "/#live-courses" },
  { label: "Course", href: "/#lessons" },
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
      { label: "Live Courses", href: "/#live-courses" },
      { label: "Dashboard", href: "/student" },
      { label: "Logout", href: "#", isLogout: true },
    ];
  }

  const withReading: HeaderLinkItem[] = options?.includeReading
    ? [CORE_LINKS[0], { label: "Reading", href: "/reading" }, ...CORE_LINKS.slice(1)]
    : [...CORE_LINKS];

  return [...withReading, { label: "Student", href: "/student/login" }];
}
