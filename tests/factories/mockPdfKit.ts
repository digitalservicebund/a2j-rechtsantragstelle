export const mockPdfKitDocumentStructure = () => {
  return {
    add: vi.fn(),
    end: vi.fn(),
  } as unknown as PDFKit.PDFStructureElement;
};

export const mockPdfKitDocument = (
  mockStructure: PDFKit.PDFStructureElement,
  range?: {
    start: number;
    count: number;
  },
) => {
  const pageRange = range ?? { start: 0, count: 1 };

  return {
    info: {},
    page: { margins: { bottom: 0 } },
    on: vi.fn().mockReturnThis(),
    addStructure: vi.fn().mockReturnThis(),
    end: vi.fn().mockReturnThis(),
    endMarkedContent: vi.fn().mockReturnThis(),
    text: vi.fn().mockReturnThis(),
    fontSize: vi.fn().mockReturnThis(),
    font: vi.fn().mockReturnThis(),
    markContent: vi.fn().mockReturnThis(),
    moveDown: vi.fn().mockReturnThis(),
    moveUp: vi.fn().mockReturnThis(),
    list: vi.fn().mockReturnThis(),
    save: vi.fn().mockReturnThis(),
    rotate: vi.fn().mockReturnThis(),
    rect: vi.fn().mockReturnThis(),
    stroke: vi.fn().mockReturnThis(),
    strokeColor: vi.fn().mockReturnThis(),
    restore: vi.fn().mockReturnThis(),
    switchToPage: vi.fn().mockReturnThis(),
    fillColor: vi.fn().mockReturnThis(),
    fillOpacity: vi.fn().mockReturnThis(),
    bufferedPageRange: vi.fn((_type, _options, contentFn) => {
      if (contentFn) contentFn();
      return pageRange;
    }),
    struct: vi.fn((_type, _options, contentFn) => {
      if (contentFn) contentFn();
      return mockStructure;
    }),
    addPage: vi.fn().mockReturnThis(),
    heightOfString: vi.fn().mockReturnThis(),
    currentLineHeight: vi.fn().mockReturnValue(12),
    widthOfString: vi.fn().mockReturnThis(),
    fill: vi.fn().mockReturnThis(),
  } as unknown as PDFKit.PDFDocument;
};
