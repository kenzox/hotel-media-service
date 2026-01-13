import React from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    type DragEndEvent
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    rectSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { ImageRecord } from '../../types';

// Sortable Item Component
const SortableMediaItem = ({ id, image, isSelected, onToggle, isThumbnail }: {
    id: string,
    image: ImageRecord,
    isSelected: boolean,
    onToggle: (id: string) => void,
    isThumbnail?: boolean
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className={`group flex flex-col bg-white rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-all cursor-pointer border-2 ${isSelected ? 'border-brand-500 ring-2 ring-brand-500 ring-offset-1' : 'border-transparent'}`}
            onClick={() => onToggle(id)}
        >
            {/* Image Container */}
            <div className="relative aspect-square bg-gray-100 overflow-hidden">
                <img
                    src={image.public_url}
                    alt="Hotel Media"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {/* Selection Indicator (Top Right) */}
                <div className="absolute top-2 right-2 z-10">
                    <div className={`
                        w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-200
                        ${isSelected
                            ? 'bg-brand-500 border-brand-500 text-white shadow-md'
                            : 'bg-black/20 border-white/80 hover:bg-black/30 backdrop-blur-md opacity-0 group-hover:opacity-100'
                        }
                    `}>
                        {isSelected && (
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                        )}
                    </div>
                </div>

                {/* Thumbnail Indicator (Star) - Top Left */}
                {isThumbnail && (
                    <div className="absolute top-2 left-2 z-10" title="Category Thumbnail">
                        <div className="w-6 h-6 rounded-full bg-white/90 shadow-md flex items-center justify-center">
                            <svg className="w-4 h-4 text-yellow-500 fill-current" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                        </div>
                    </div>
                )}

                {/* Overlay Gradient on Hover */}
                <div className={`absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />
            </div>

            {/* Footer with Tags */}
            <div className="p-2 bg-white min-h-[36px] flex items-center">
                {image.tags && image.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                        {image.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="text-[10px] text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded-md font-medium">
                                #{tag}
                            </span>
                        ))}
                        {image.tags.length > 3 && (
                            <span className="text-[10px] text-gray-400 font-medium px-1">
                                +{image.tags.length - 3}
                            </span>
                        )}
                    </div>
                ) : (
                    <span className="text-[10px] text-gray-300 italic">No tags</span>
                )}
            </div>
        </div>
    );
};

interface MediaGridProps {
    images: ImageRecord[];
    onReorder: (items: ImageRecord[]) => void;
    onDelete: (id: string) => void;
    selectedIds: Set<string>;
    onToggleSelection: (id: string) => void;
    onRemoveTag: (id: string, tag: string) => void;
    thumbnailUrls?: Set<string>;
}

export const MediaGrid: React.FC<MediaGridProps> = ({ images, onReorder, selectedIds, onToggleSelection, thumbnailUrls = new Set() }) => {
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 10,
            },
        }),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 250,
                tolerance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = images.findIndex((img) => img.id === active.id);
            const newIndex = images.findIndex((img) => img.id === over.id);

            const newOrder = arrayMove(images, oldIndex, newIndex);
            onReorder(newOrder);
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={images.map(img => img.id)}
                strategy={rectSortingStrategy}
            >
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {images.map((image) => (
                        <SortableMediaItem
                            key={image.id}
                            id={image.id}
                            image={image}
                            isSelected={selectedIds.has(image.id)}
                            onToggle={onToggleSelection}
                            isThumbnail={image.public_url ? thumbnailUrls.has(image.public_url) : false}
                        />
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
};
