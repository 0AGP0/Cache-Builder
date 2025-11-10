export interface EmbeddedFont {
  family: string;
  src: string;
  format: string;
}

export interface BoundingBox {
  width: number;
  height: number;
}

export interface ElementData {
  html: string;
  branchHtml?: string;
  computedStyles: Record<string, string>;
  inlineStyles: string;
  cssVariables?: Record<string, string>;
  classes: string[];
  id: string;
  matchedStyles: string[];
  images: string[];
  fonts: string[];
  embeddedFonts?: EmbeddedFont[];
  boundingBox?: BoundingBox;
  branchBounding?: BoundingBox;
  url: string;
  timestamp: string;
}

export interface Component {
  id: string;
  type: 'element' | 'container' | 'text' | 'image';
  data: ElementData | any;
  children?: Component[];
  style?: React.CSSProperties;
}

export interface Page {
  id: string;
  name: string;
  components: Component[];
  createdAt: string;
  updatedAt: string;
}




