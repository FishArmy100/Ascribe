import { use_app_i18n } from "@components/providers/LanguageProvider";
import __t from "@fisharmy100/react-auto-i18n";
import { Box, Typography, useTheme } from "@mui/material";
import { useMemo } from "react";
import * as meta from "@src/meta";
import { PAGE_HEADER_SPACING } from "@src/pages/page_utils";


export default function Footer(): React.ReactElement
{
    const theme = useTheme();
    const i18n = use_app_i18n();
    const content = useMemo(() => {
        return __t("footer", "{{Ascribe}} © {{$year}}", { year: meta.APP_YEAR })
    }, [i18n])

    return (
        <Box
            component="footer"
            sx={{
                bgcolor: theme.palette.primary.dark,
                color: theme.palette.primary.contrastText,
                py: 1,
                mt: `calc(100vh - ${theme.spacing(PAGE_HEADER_SPACING + 10)})`,
            }}
        >
            <Typography 
                textAlign="center" 
                variant="body2" 
                fontStyle="italic"
                color={theme.palette.primary.contrastText}
            >
                {content}
            </Typography>
        </Box>
    )
}