import StockBarangPage from "./StockBarangPage";

export default function FinishingMaterialPage() {
  return (
    <StockBarangPage
      title="Material Kemas"
      tipe="P"
      defaultUnit="unit"
      showTop5={false}
      showUsagePie={true}
      showDeptUsage={false}
    />
  );
}