import QuickEntryForm from "../components/QuickEntryForm";

export default function CategorizePayPage({ onExpenseAdded }) {
  return (
    <div className="max-w-xl">
      <QuickEntryForm onExpenseAdded={onExpenseAdded} />
    </div>
  );
}
