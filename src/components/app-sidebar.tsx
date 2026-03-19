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
  IconCategory,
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
      title: "Categorias",
      url: "/category",
      icon: <IconCategory />,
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
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard">
                <div className="bg-primary text-primary-foreground flex  items-center justify-center rounded-lg">
                  {/*<IconBox className="size-4" />*/}
                  <Image
                    width={"40"}
                    height={"40"}
                    className="object-cover rounded-md"
                    alt="Inventario espoch"
                    src={"/logoespoch.webp"}
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">Espoch</span>
                  <span className="truncate text-xs">Inventario</span>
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
