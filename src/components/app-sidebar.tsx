"use client";

import * as React from "react";

import { NavMain } from "@/components/nav-main";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  IconBox,
  IconChartBar,
  IconUsers,
  IconHome,
  IconMapPin,
  IconFileText,
} from "@tabler/icons-react";
import Link from "next/link";
import Image from "next/image";

const data = {
  navMain: [
    {
      title: "Inicio",
      url: "/dashboard",
      icon: <IconHome />,
      isActive: true,
    },
    {
      title: "Ubicaciones",
      url: "/location",
      icon: <IconMapPin />,
    },
    {
      title: "Items",
      url: "/items",
      icon: <IconBox />,
      items: [
        { title: "Listado", url: "/items" },
        { title: "Importar", url: "/items/import" },
        { title: "Mover items", url: "/items/move" },
      ],
    },
    {
      title: "Reportes",
      url: "/reportes/inventario",
      icon: <IconChartBar />,
      items: [
        { title: "Inventario actual", url: "/reportes/inventario" },
        { title: "Operativo", url: "/reportes/operativo" },
      ],
    },
    {
      title: "Usuarios",
      url: "/user",
      icon: <IconUsers />,
    },
    {
      title: "Logs",
      url: "/logs",
      icon: <IconFileText />,
    },
    // {
    //   title: "Configuracion",
    //   url: "/dashboard/configuracion",
    //   icon: <IconSettings />,
    // },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="bg-white" size="lg" asChild>
              <Link href="/dashboard">
                <div className="flex items-center justify-center group-data-[collapsible=icon]:hidden">
                  <Image
                    width={160}
                    height={64}
                    className="object-contain"
                    alt="ESPOCH Sede Orellana"
                    src={"/logo-espoch-orellana.png"}
                    priority
                  />
                </div>
                <div className="hidden items-center justify-center group-data-[collapsible=icon]:flex">
                  <Image
                    width={32}
                    height={32}
                    className="object-contain"
                    alt="ESPOCH"
                    src={"/logo-espoch-orellana.png"}
                  />
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
