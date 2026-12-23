"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const CERTIFICATE_TYPES = ["Bonafide", "Character", "Provisional", "Migration"];

const EMPTY = { name: "", enrollment: "", course: "", remarks: "" };

export function CertificateWorkspace() {
  const [form, setForm] = useState(EMPTY);
  const [type, setType] = useState(CERTIFICATE_TYPES[0]);

  const update =
    (field: keyof typeof EMPTY) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.name.trim() || !form.enrollment.trim() || !form.course.trim()) {
      toast.error("Please fill in name, enrollment number and course.");
      return;
    }
    // TODO: send to the backend once the API exists.
    toast.success(`${type} certificate queued for ${form.name.trim()}`);
    setForm(EMPTY);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Certificate details</CardTitle>
          <CardDescription>All fields except remarks are required.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Student name</Label>
              <Input id="name" value={form.name} onChange={update("name")} placeholder="Enter student name" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="enrollment">Enrollment number</Label>
              <Input id="enrollment" value={form.enrollment} onChange={update("enrollment")} placeholder="Enter enrollment number" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="course">Course</Label>
              <Input id="course" value={form.course} onChange={update("course")} placeholder="Enter course name" />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Certificate type</Label>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Certificate type">
                {CERTIFICATE_TYPES.map((t) => (
                  <Button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={type === t}
                    variant={type === t ? "default" : "outline"}
                    onClick={() => setType(t)}
                  >
                    {t}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="remarks">Remarks (optional)</Label>
              <Textarea id="remarks" value={form.remarks} onChange={update("remarks")} />
            </div>
            <div className="flex gap-2">
              <Button type="submit">Generate certificate</Button>
              <Button type="button" variant="outline" onClick={() => setForm(EMPTY)}>
                Reset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>Updates as you type.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex min-h-72 flex-col items-start gap-4 rounded-lg border bg-background p-6">
            <p className="text-xs tracking-widest text-muted-foreground uppercase">
              Banaras Hindu University
            </p>
            <h2 className="text-2xl font-semibold">{type} Certificate</h2>
            <p className="text-sm leading-relaxed">
              This is to certify that{" "}
              <strong>{form.name.trim() || "[Student name]"}</strong>, enrollment
              number <strong>{form.enrollment.trim() || "[Enrollment no.]"}</strong>,
              is a student of <strong>{form.course.trim() || "[Course]"}</strong>.
            </p>
            {form.remarks.trim() && (
              <p className="text-sm text-muted-foreground">{form.remarks}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
