import { Award, CircleAlert, Clock, FileCheck2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = { title: "Dashboard | BHU Certificates" };

// No certificates exist yet. Replace with real counts once the backend is connected.
const STATS = [
  { label: "Total certificates", value: 0, icon: Award },
  { label: "Generated", value: 0, icon: FileCheck2 },
  { label: "Pending", value: 0, icon: Clock },
  { label: "Failed", value: 0, icon: CircleAlert },
];

export default function DashboardPage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-8 py-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of certificate generation.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader>
              <CardDescription className="flex items-center justify-between">
                {label}
                <Icon className="size-4" />
              </CardDescription>
              <CardTitle className="text-3xl">{value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent certificates</CardTitle>
          <CardDescription>The latest certificate requests.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell colSpan={5} className="py-10">
                  <div className="flex flex-col items-start gap-3">
                    <p className="text-muted-foreground">
                      No certificates yet.
                    </p>
                    <Link
                      href="/workspace"
                      className={buttonVariants({ variant: "outline" })}
                    >
                      Go to workspace
                    </Link>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
