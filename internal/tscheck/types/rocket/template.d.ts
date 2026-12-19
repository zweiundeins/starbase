export type TaggedLiteralScope = {
    signalPathBase: string;
    localSignals?: Record<string, string>;
    rowSignals?: Record<string, string>;
    rowKeys?: Record<string, [string, string]>;
};
export declare const rocketRowKeysProp = "__rocketFor";
export declare const rocketRowKeysAttr = "rocket-for";
export type TaggedLiteral = (strings: TemplateStringsArray, ...values: unknown[]) => DocumentFragment;
export declare const appendComposedTemplateValue: (fragment: DocumentFragment, value: unknown) => void;
export declare function hypertext(render: (string: string) => ParentNode, postprocess: (root: ParentNode) => DocumentFragment): ({ raw: strings }: TemplateStringsArray, ...values: unknown[]) => DocumentFragment;
export declare const signalNameAttributes: Set<string>;
export declare const rocketDispatchActionName = "dispatchRocket";
export declare const rocketRefAttr = "data-rocket-ref";
export declare const hasRocketScopedExpression: (value: string) => boolean;
export declare const encodeSignalKey: (path: string) => string;
export declare const rewriteDataAttributes: (root: ParentNode, scope?: TaggedLiteralScope) => void;
