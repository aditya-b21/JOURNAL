
export interface DetectedTrade {
  id: string;
  symbol: string;
  trade_type: 'BUY' | 'SELL';
  quantity: number;
  entry_price: number;
  exit_price?: number;
  trade_status: 'OPEN' | 'CLOSED' | 'CANCELLED';
  confidence: number;
  source: string;
  detected_at: string;
  raw_data?: any;
}

export class TradeDetectionService {
  static async processImage(file: File): Promise<DetectedTrade[]> {
    // Mock OCR processing with realistic data
    await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate processing time
    
    const mockTrades: DetectedTrade[] = [
      {
        id: `detected_${Date.now()}_1`,
        symbol: 'RELIANCE',
        trade_type: 'BUY',
        quantity: 100,
        entry_price: 2450.50,
        trade_status: 'OPEN',
        confidence: 0.95,
        source: `Image: ${file.name}`,
        detected_at: new Date().toISOString(),
        raw_data: { detection_method: 'OCR', file_type: 'image' }
      }
    ];
    
    return mockTrades;
  }

  static async processVideo(file: File): Promise<DetectedTrade[]> {
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const mockTrades: DetectedTrade[] = [
      {
        id: `detected_${Date.now()}_2`,
        symbol: 'TCS',
        trade_type: 'SELL',
        quantity: 50,
        entry_price: 3200.00,
        exit_price: 3250.00,
        trade_status: 'CLOSED',
        confidence: 0.88,
        source: `Video: ${file.name}`,
        detected_at: new Date().toISOString(),
        raw_data: { detection_method: 'Video Analysis', file_type: 'video' }
      }
    ];
    
    return mockTrades;
  }

  static async processCSV(file: File): Promise<DetectedTrade[]> {
    const text = await file.text();
    const lines = text.split('\n');
    const trades: DetectedTrade[] = [];
    
    // Skip header and process each line
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const columns = line.split(',');
      if (columns.length >= 5) {
        trades.push({
          id: `detected_${Date.now()}_${i}`,
          symbol: columns[0]?.trim() || 'UNKNOWN',
          trade_type: (columns[1]?.trim() as 'BUY' | 'SELL') || 'BUY',
          quantity: parseInt(columns[2]?.trim() || '0'),
          entry_price: parseFloat(columns[3]?.trim() || '0'),
          trade_status: (columns[4]?.trim() as 'OPEN' | 'CLOSED') || 'OPEN',
          confidence: 0.99,
          source: `CSV: ${file.name}`,
          detected_at: new Date().toISOString(),
          raw_data: { detection_method: 'CSV Import', file_type: 'csv', row: i }
        });
      }
    }
    
    return trades;
  }

  static async processPDF(file: File): Promise<DetectedTrade[]> {
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    const mockTrades: DetectedTrade[] = [
      {
        id: `detected_${Date.now()}_3`,
        symbol: 'INFY',
        trade_type: 'BUY',
        quantity: 75,
        entry_price: 1650.25,
        exit_price: 1675.50,
        trade_status: 'CLOSED',
        confidence: 0.92,
        source: `PDF: ${file.name}`,
        detected_at: new Date().toISOString(),
        raw_data: { detection_method: 'PDF Text Extraction', file_type: 'pdf' }
      }
    ];
    
    return mockTrades;
  }
}
