export interface YamlDriver {
	/** Throws an Error that says what is wrong when the text is not YAML. */
	parse(source: string): unknown;
}
