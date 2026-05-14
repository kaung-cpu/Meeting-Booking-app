import { Outlet, useNavigate } from "react-router-dom";

import { useQuery } from "@apollo/client/react";
import CardNav, { type CardNavItem } from "./components/CardNav";
import { ME } from "./graphql/auth";

type User = { id: string; email: string; name: string; role: string };

export default function PublicShell() {

  const navigate = useNavigate();

  const { data } = useQuery<{ me: User | null }>(ME, {
    fetchPolicy: "network-only",
  });

  const me = data?.me;

  const cardItems: CardNavItem[] = [
    {
      label: "Booking",
      bgColor: "#40608f",
      textColor: "#fff",
      links: [
        {
          label: "New Booking",
          href: "/booking",
          ariaLabel: "New Booking",
        },
      ],
    },
    {
      label: "View",
      bgColor: "#40608f",
      textColor: "#fff",
      links: [
        {
          label: "Calendar",
          href: "/calendar",
          ariaLabel: "Calendar",
        },
      ],
    },
    {
      label: "Account",
      bgColor: "#40608f",
      textColor: "#fff",
      links: [
        {
          label: "Settings",
          href: "/account",
          ariaLabel: "Account settings",
        },
      ],
    },
  ];

  if (me) {
    // If logged in, show logout as the last card (instead of admin-user differences)
    cardItems.push({
      label: "User",
      bgColor: "#2F293A",
      textColor: "#fff",
      links: [
        {
          label: `${me.name} (${me.role})`,
          href: "#",
          ariaLabel: "User info",
        },
        {
          label: "Logout",
          href: "#",
          ariaLabel: "Logout",
          onClick: () => {
            localStorage.removeItem("token");
            navigate("/login", { replace: true });
          },
        },
      ],
    });

    if (me.role === "ADMIN") {
      cardItems.push({
        label: "Admin",
        bgColor: "#2F293A",
        textColor: "#fff",
        links: [
          {
            label: "Admin Panel",
            href: "/admin",
            ariaLabel: "Admin Panel",
          },
        ],
      });
    }
  } else {
    // If logged out, show a Login card in the same general area.
    cardItems.push({
      label: "User",
      bgColor: "#2F293A",
      textColor: "#fff",
      links: [
        {
          label: "Login",
          href: "/login",
          ariaLabel: "Login",
        },
      ],
    });
  }

  // Avoid pushing a bunch of content on routes where CardNav isn't desired.
  // We still show it on all public routes (incl welcome/login/register).

  const isAdmin = false;

  return (
    <>
      <CardNav
        logo="Meeting Booking"
        logoAlt="Meeting booking"
        items={cardItems}
        baseColor="#c2c2c2"
        menuColor="#000"
        buttonBgColor="#3f4c92"
        buttonTextColor="#fff"
        buttonText={me ? "Go to Admin" : "Sign In"}
        buttonHref={me ? "/admin" : "/login"}
        isAdmin={isAdmin}
        ease="power3.out"
      />
      <Outlet />
    </>
  );
}

