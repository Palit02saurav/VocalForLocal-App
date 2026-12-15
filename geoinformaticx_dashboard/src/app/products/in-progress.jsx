import Products from "@/screens/Products";

export default function Route() {
  return (
    <Products
      approvalStatus="Pending"
      title="In Progress"
      subtitle="Products you've submitted that are waiting for admin approval."
    />
  );
}
