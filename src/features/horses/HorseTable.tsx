import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
} from '@mui/material';
import type { MouseEvent } from 'react';
import type { Horse } from '../../api/schemas';
import { display, formatNumber } from '../../domain/format';

interface HorseTableProps {
  horses: Horse[];
  page: number;
  onPageChange: (event: MouseEvent<HTMLButtonElement> | null, page: number) => void;
}

const ROWS_PER_PAGE = 10;

export function HorseTable({ horses, page, onPageChange }: HorseTableProps) {
  const visibleHorses = horses.slice(
    page * ROWS_PER_PAGE,
    (page + 1) * ROWS_PER_PAGE,
  );

  return (
    <>
      <TableContainer sx={{ overflowX: 'auto' }}>
        <Table aria-label="Horses and ponies">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Favourite food</TableCell>
              <TableCell align="right">Height (cm)</TableCell>
              <TableCell align="right">Weight (kg)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleHorses.map((horse) => (
              <TableRow key={horse.id}>
                <TableCell>{display(horse.name)}</TableCell>
                <TableCell>
                  {display(horse.profile?.favouriteFood)}
                </TableCell>
                <TableCell align="right">
                  {formatNumber(horse.profile?.physical?.height)}
                </TableCell>
                <TableCell align="right">
                  {formatNumber(horse.profile?.physical?.weight)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={horses.length}
        page={page}
        onPageChange={onPageChange}
        rowsPerPage={ROWS_PER_PAGE}
        rowsPerPageOptions={[10]}
      />
    </>
  );
}
