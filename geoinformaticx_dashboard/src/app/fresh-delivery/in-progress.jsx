import Products from "@/screens/Products";

export default function Route() {
  return (
    <Products
      deliveryType="Fresh"
      approvalStatus="Pending"
      title="Fresh Delivery - In Progress"
      subtitle="Fresh products you've submitted that are waiting for admin approval."
    />
  );
}
