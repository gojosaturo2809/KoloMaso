#!/usr/bin/env python3
"""Détoure les montures source et produit des PNG prêts à être contrôlés.

Dépendances : Pillow et rembg avec son extra CPU.
Exemple : python scripts/prepare_frames.py /chemin/vers/Kolomaso
"""

from __future__ import annotations

import argparse
import hashlib
import math
import re
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from rembg import new_session, remove


CANVAS_SIZE = 800
CONTENT_RATIO = 0.9
ALPHA_THRESHOLD = 20
CONTACT_COLUMNS = 4
CONTACT_CELL_WIDTH = 260
CONTACT_CELL_HEIGHT = 300
CONTACT_BACKGROUND = (36, 95, 158)
REMBG_MODEL = "u2netp"


def frame_sort_key(path: Path) -> tuple[int, str]:
    match = re.search(r"frame-(\d+)", path.stem, re.IGNORECASE)
    return (int(match.group(1)) if match else math.inf, path.name.lower())


def normalized_output(image: Image.Image) -> Image.Image:
    foreground = image.convert("RGBA")
    alpha = foreground.getchannel("A")
    thresholded_alpha = alpha.point(
        lambda value: 0 if value <= ALPHA_THRESHOLD else value
    )
    foreground.putalpha(thresholded_alpha)

    bounds = thresholded_alpha.getbbox()
    if bounds is None:
        raise ValueError("aucun pixel avec alpha > 20 après suppression du fond")

    cropped = foreground.crop(bounds)
    target_side = round(CANVAS_SIZE * CONTENT_RATIO)
    scale = min(1.0, target_side / cropped.width, target_side / cropped.height)
    resized_size = (
        max(1, round(cropped.width * scale)),
        max(1, round(cropped.height * scale)),
    )
    if resized_size != cropped.size:
        cropped = cropped.resize(resized_size, Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
    position = (
        (CANVAS_SIZE - cropped.width) // 2,
        (CANVAS_SIZE - cropped.height) // 2,
    )
    canvas.alpha_composite(cropped, position)
    return canvas


def remove_background(image_path: Path, session: object) -> Image.Image:
    with Image.open(image_path) as source:
        source_rgba = source.convert("RGBA")

    result = remove(source_rgba, session=session)
    if isinstance(result, Image.Image):
        return result.convert("RGBA")
    if isinstance(result, bytes):
        with Image.open(BytesIO(result)) as decoded:
            return decoded.convert("RGBA")
    raise TypeError(f"rembg a renvoyé un type inattendu : {type(result).__name__}")


def find_pngs(input_dir: Path) -> list[Path]:
    if not input_dir.is_dir():
        raise NotADirectoryError(f"Dossier d’entrée introuvable : {input_dir}")
    return sorted(
        (path for path in input_dir.rglob("*") if path.is_file() and path.suffix.lower() == ".png"),
        key=frame_sort_key,
    )


def build_contact_sheet(outputs: list[tuple[Path, str]], output_path: Path) -> None:
    rows = math.ceil(len(outputs) / CONTACT_COLUMNS)
    sheet = Image.new(
        "RGB",
        (CONTACT_COLUMNS * CONTACT_CELL_WIDTH, rows * CONTACT_CELL_HEIGHT),
        CONTACT_BACKGROUND,
    )
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()

    for index, (image_path, source_name) in enumerate(outputs):
        column = index % CONTACT_COLUMNS
        row = index // CONTACT_COLUMNS
        left = column * CONTACT_CELL_WIDTH
        top = row * CONTACT_CELL_HEIGHT
        with Image.open(image_path) as image:
            preview = image.convert("RGBA")
        preview.thumbnail((CONTACT_CELL_WIDTH - 24, CONTACT_CELL_HEIGHT - 58), Image.Resampling.LANCZOS)
        image_left = left + (CONTACT_CELL_WIDTH - preview.width) // 2
        image_top = top + 8 + (CONTACT_CELL_HEIGHT - 58 - preview.height) // 2
        sheet.paste(preview, (image_left, image_top), preview)
        draw.text((left + 10, top + CONTACT_CELL_HEIGHT - 42), image_path.name, fill="white", font=font)
        draw.text((left + 10, top + CONTACT_CELL_HEIGHT - 25), source_name, fill="white", font=font)

    sheet.save(output_path, format="PNG", optimize=True)


def prepare_frames(input_dir: Path, output_dir: Path, first_id: int) -> None:
    pngs = find_pngs(input_dir)
    if not pngs:
        raise FileNotFoundError(f"Aucun PNG trouvé dans {input_dir}")

    output_dir.mkdir(parents=True, exist_ok=True)
    session = new_session(REMBG_MODEL)
    content_hashes: dict[str, Path] = {}
    outputs: list[tuple[Path, str]] = []
    next_id = first_id

    for source_path in pngs:
        digest = hashlib.sha256(source_path.read_bytes()).hexdigest()
        duplicate_of = content_hashes.get(digest)
        if duplicate_of is not None:
            print(f"Doublon ignoré : {source_path.name} = {duplicate_of.name} (SHA-256 {digest})")
            continue

        content_hashes[digest] = source_path
        output_path = output_dir / f"monture-{next_id}.png"
        try:
            processed = normalized_output(remove_background(source_path, session))
            processed.save(output_path, format="PNG", optimize=True)
        except Exception as error:
            output_path.unlink(missing_ok=True)
            raise RuntimeError(f"Échec du traitement de {source_path.name} : {error}") from error

        outputs.append((output_path, source_path.name))
        print(f"{source_path.name} -> {output_path.name}")
        next_id += 1

    contact_path = output_dir / "contact-sheet.png"
    build_contact_sheet(outputs, contact_path)
    print(f"Planche contact : {contact_path}")
    print(f"Images uniques traitées : {len(outputs)} / {len(pngs)}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input_dir", type=Path, help="Dossier contenant les PNG source")
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).resolve().parent / "out",
        help="Dossier de sortie (par défaut : scripts/out)",
    )
    parser.add_argument(
        "--first-id",
        type=int,
        default=16,
        help="Numéro de la première monture de sortie",
    )
    args = parser.parse_args()
    prepare_frames(args.input_dir, args.output_dir, args.first_id)


if __name__ == "__main__":
    main()
