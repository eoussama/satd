import type { IField } from "../property.type.ts";
import type { ITextDrawsProps } from "./textdraws.props.type.ts";



/**
 * @description
 * Props of the TextProperty component
 */
export interface ITextPropertyProps extends ITextDrawsProps {

  /**
   * @description
   * What is edited: what a text says, which it is unless given, or the texture a sprite names
   */
  field?: IField<string>;
}
