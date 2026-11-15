import { Empty } from "@/components/shared";
export default function Missing() {
  return (
    <div className="narrow page">
      <Empty
        pageTitle
        title="Page unavailable"
        text="Check the address and the account you are signed in with."
      />
    </div>
  );
}
