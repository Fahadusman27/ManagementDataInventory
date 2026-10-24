import StockBarangPage from "./StockBarangPage";

export default function FinishingMaterialPage() {
  return (
    <StockBarangPage
      title="Finishing Material"
      tipe="P"
      defaultUnit="ton"
      showTop5={false}
      showUsagePie={true}   // pie by Item
      showDeptUsage={false}
    />
  );
}