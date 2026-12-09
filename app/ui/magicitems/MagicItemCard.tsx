import {
  Disclosure,
  DisclosureButton,
  DisclosurePanel,
} from "@headlessui/react";
import { useTranslations } from "next-intl";

import Card from "../containers/Card";
import Icon from "../components/Icon";
import IconType from "../buttons/BaseButton/IconType";
import RecordThumbnail from "../components/RecordThumbnail";
import RecordDisplayImage from "../components/RecordDisplayImage";
import pageMetaFields from "@/app/lib/config/pageMetaFields";
import MagicItemMetaField from "@/app/lib/definitions/enums/magicitem/MagicItemMetaField";
import MagicItem from "@/app/lib/definitions/interfaces/magicitem/MagicItem";
import resolveFieldValue from "@/app/lib/utils/data/resolveFieldValue";

const MagicItemCard = (props: { cardItem: MagicItem }) => {
  const t = useTranslations();

  return (
    <Disclosure>
      <Card compact className="my-2 w-full gap-x-4 text-sm">
        {/* Beside the button, not inside it: the thumbnail's alt text
            would otherwise join the button's accessible name. */}
        <div className="mb-2 flex w-full items-start gap-3">
          <RecordThumbnail
            image={props.cardItem.image}
            name={props.cardItem.name}
            size="md"
          />
          <DisclosureButton className="flex min-w-0 flex-1 group">
            <div className="flex-1 text-left">
              <h3 className="font-display text-xl font-bold">
                {pageMetaFields[MagicItemMetaField.name].getDatum(
                  props.cardItem[MagicItemMetaField.name]
                )}
              </h3>
              <p>
                {props.cardItem[MagicItemMetaField.attuned] === true &&
                  t("magicItems.card.attunementRequired")}
              </p>
            </div>
            <div className="w-[250px] px-2">
              <div className="text-xl">
                {resolveFieldValue(
                  pageMetaFields[MagicItemMetaField.type],
                  props.cardItem[MagicItemMetaField.type],
                  t
                )}
              </div>
              <div className="text-ink-muted">
                {resolveFieldValue(
                  pageMetaFields[MagicItemMetaField.rarity],
                  props.cardItem[MagicItemMetaField.rarity],
                  t
                )}
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center">
              <Icon
                iconType={IconType.chevronDown}
                className="transition-transform group-data-open:rotate-180"
              />
            </div>
          </DisclosureButton>
        </div>
        <DisclosurePanel>
          {props.cardItem.image && (
            <div className="flex justify-center p-2">
              <RecordDisplayImage
                image={props.cardItem.image}
                name={props.cardItem.name}
              />
            </div>
          )}
          <div className="flex w-full p-2">
            <div className="mb-1 p-3 text-base first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:text-accent">
              {pageMetaFields.description.getDatum(props.cardItem.description)}
            </div>
          </div>
        </DisclosurePanel>
      </Card>
    </Disclosure>
  );
};

export default MagicItemCard;
