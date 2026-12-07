import type {
  LeasePriceResponse,
  PDFBlock,
  PDFPageDefinition,
  QuotationData,
} from "@src/features";

import { Header } from "../ui/PDFHeader";
import { MapSectionPDF } from "../ui/PDFMapSection";
import { SavingsSectionPDF } from "../ui/PDFSavingsSection";
import { ComparisonSectionPDF } from "../ui/PDFComparisonSection";

interface CreateFixedPdfPagesOptions {
  readonly data: QuotationData;
  readonly leaseData: LeasePriceResponse;
  readonly mapImageUrl?: string;
}

/**
 * 고정 페이지(page-1, page-2) 생성
 *
 * Map 섹션과 절감액/비교 섹션은 항상 고정
 */
export function createFixedPdfPages({
  data,
  leaseData,
  mapImageUrl,
}: CreateFixedPdfPagesOptions): readonly PDFPageDefinition[] {
  const page1Blocks: PDFBlock[] = [
    {
      id: "header",
      content: <Header />,
    },
    {
      id: "map-section",
      content: <MapSectionPDF data={data} mapImageUrl={mapImageUrl} />,
    },
  ];

  const page2Blocks: PDFBlock[] = [
    {
      id: "savings-section",
      content: <SavingsSectionPDF leaseData={leaseData} />,
    },
    {
      id: "comparison-section",
      content: <ComparisonSectionPDF leaseData={leaseData} />,
    },
  ];

  return [
    { key: "page-1", blocks: page1Blocks },
    { key: "page-2", blocks: page2Blocks },
  ];
}
