import { ArrowLeft, Compass } from "lucide-react";
import { Button, EmptyState } from "@/components/ui";

export default function NotFound() {
  return <EmptyState icon={Compass} title="Page not found" text="This address does not exist in FE-Reelix." action={<Button variant="primary" to="/channels" icon={ArrowLeft}>Go to the channels</Button>} />;
}
