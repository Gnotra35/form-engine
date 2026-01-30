import type { LoaderFunctionArgs, MetaArgs as RouterMetaArgs } from "react-router";

export namespace Route {
    export type LoaderArgs = LoaderFunctionArgs;
    export type MetaArgs = RouterMetaArgs;
    export type ComponentProps = {
        loaderData: any;
        params: any;
    };
}
